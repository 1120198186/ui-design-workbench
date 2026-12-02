import json
import os
import sqlite3
import urllib.request
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, ValidationError

ROOT = Path(__file__).resolve().parents[1]
DB = Path(os.getenv("WORKBENCH_DB", ROOT / "data" / "projects.sqlite3"))
app = FastAPI(title="界面工作台", docs_url=None, redoc_url=None)


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Item(Model):
    title: str = Field(min_length=1, max_length=100)
    body: str = Field(max_length=1200)


class Content(Model):
    title: str = Field(min_length=1, max_length=100)
    subtitle: str = Field(max_length=500)
    items: list[Item] = Field(min_length=1, max_length=12)


class Layout(Model):
    arrangement: Literal["list", "grid"]
    spacing: Literal["compact", "comfortable"]
    heading: Literal["left", "center"]


class Interaction(Model):
    behavior: Literal["inline", "dialog"]
    label: str = Field(min_length=1, max_length=16)


STAGES = {"content": Content, "layout": Layout, "interaction": Interaction}
NAMES = {"content": "内容结构", "layout": "页面编排", "interaction": "交互状态"}


class NewProject(Model):
    name: str = Field(min_length=1, max_length=48)


class Revision(Model):
    revision: int = Field(ge=1)


class Change(Revision):
    stage: Literal["content", "layout", "interaction"]
    values: dict
    confirm: bool = False


class RequestAI(Revision):
    stage: Literal["content", "layout", "interaction"]
    values: dict
    instruction: str = Field(min_length=1, max_length=2000)


@contextmanager
def connection(write=False):
    DB.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(DB, timeout=10)
    db.row_factory = sqlite3.Row
    try:
        if write:
            db.execute("BEGIN IMMEDIATE")
        yield db
        db.commit()
    finally:
        db.close()


def now():
    return datetime.now(timezone.utc).isoformat()


def initial(name, sample=False):
    items = [
        {"title": "设计语境", "body": "从真实使用场景出发，记录影响界面决策的线索。"},
        {"title": "排版观察", "body": "观察字级、行长与留白如何改变一段内容的阅读节奏。"},
        {"title": "交互笔记", "body": "收集值得反复体验的反馈、状态变化与细微转场。"},
    ] if sample else [{"title": "第一个条目", "body": "在内容面板中填写条目说明。"}]
    return {"content": {"title": "设计阅读清单" if sample else name, "subtitle": "收藏灵感，整理日常观察。" if sample else "", "items": items},
            "layout": {"arrangement": "list", "spacing": "comfortable", "heading": "left"},
            "interaction": {"behavior": "inline", "label": "查看详情"}}


def record(db, pid, name, state, approved, note):
    rev = db.execute("SELECT COALESCE(MAX(rev),0)+1 FROM versions WHERE pid=?", (pid,)).fetchone()[0]
    stamp = now()
    db.execute("INSERT INTO versions VALUES (?,?,?,?,?,?)", (pid, rev, json.dumps(state, ensure_ascii=False), approved, note, stamp))
    return dict(id=pid, name=name, state=state, approved=approved, revision=rev, updated=stamp)


def add_project(db, name, sample=False):
    pid = uuid.uuid4().hex
    db.execute("INSERT INTO projects VALUES (?,?)", (pid, name))
    return record(db, pid, name, initial(name, sample), int(sample), "初始示例" if sample else "创建项目")


def setup():
    with connection(True) as db:
        db.execute("CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY,name TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS versions (pid TEXT,rev INTEGER,state TEXT,approved INTEGER,note TEXT,updated TEXT,PRIMARY KEY(pid,rev))")
        if not db.execute("SELECT 1 FROM projects LIMIT 1").fetchone():
            add_project(db, "阅读清单示例", True)


setup()


def get(db, pid, rev=None):
    rows = db.execute("SELECT p.name,v.* FROM projects p JOIN versions v ON p.id=v.pid WHERE p.id=? " +
                      ("AND v.rev=? " if rev is not None else "") + "ORDER BY v.rev DESC LIMIT 1",
                      (pid, rev) if rev is not None else (pid,)).fetchone()
    if not rows:
        raise HTTPException(404, "项目或版本不存在")
    return dict(id=pid, name=rows["name"], state=json.loads(rows["state"]), approved=rows["approved"], revision=rows["rev"], updated=rows["updated"])


def check(p, revision, stage=None):
    if p["revision"] != revision:
        raise HTTPException(409, "其他窗口已保存新版本。请重新载入项目后再修改。")
    if stage and list(STAGES).index(stage) > p["approved"]:
        raise HTTPException(409, "请先确认前一阶段")


def validated(stage, values):
    try:
        return STAGES[stage].model_validate(values).model_dump()
    except ValidationError:
        raise HTTPException(422, "字段格式不符合当前阶段要求，请检查文本、条目数量和选项。")


@app.get("/api/projects")
def projects():
    with connection() as db:
        return [dict(r) for r in db.execute("SELECT p.id,p.name,MAX(v.updated) updated FROM projects p JOIN versions v ON p.id=v.pid GROUP BY p.id ORDER BY updated DESC")]


@app.post("/api/projects")
def create(req: NewProject):
    with connection(True) as db:
        return add_project(db, req.name)


@app.get("/api/projects/{pid}")
def project(pid: str):
    with connection() as db:
        return get(db, pid)


@app.post("/api/projects/{pid}/save")
def save(pid: str, req: Change):
    with connection(True) as db:
        p = get(db, pid)
        check(p, req.revision, req.stage)
        values = validated(req.stage, req.values)
        ix = list(STAGES).index(req.stage)
        changed = p["state"][req.stage] != values
        p["state"][req.stage] = values
        approved = min(p["approved"], ix) if changed else p["approved"]
        if req.confirm:
            approved = max(approved, ix + 1)
        if not changed and approved == p["approved"]:
            return p
        return record(db, pid, p["name"], p["state"], approved, ("确认" if req.confirm else "保存") + NAMES[req.stage])


@app.get("/api/projects/{pid}/versions")
def versions(pid: str):
    with connection() as db:
        return [dict(r) for r in db.execute("SELECT rev,note,updated FROM versions WHERE pid=? ORDER BY rev DESC", (pid,))]


@app.post("/api/projects/{pid}/versions/{rev}/restore")
def restore(pid: str, rev: int, req: Revision):
    with connection(True) as db:
        p, old = get(db, pid), get(db, pid, rev)
        check(p, req.revision)
        return record(db, pid, p["name"], old["state"], old["approved"], f"恢复自 v{rev}")


@app.post("/api/projects/{pid}/proposal")
def propose(pid: str, req: RequestAI):
    with connection() as db:
        p = get(db, pid)
    check(p, req.revision, req.stage)
    current = validated(req.stage, req.values)
    model = os.getenv("WORKBENCH_MODEL")
    if not model:
        raise HTTPException(503, "尚未配置本地模型。可复制本轮提示词，将 AI 返回的 JSON 粘贴到候选方案中。")
    payload = {"model": model, "stream": False, "format": STAGES[req.stage].model_json_schema(),
               "messages": [{"role": "system", "content": "你是一位中文 UI 设计助理。仅修改指定阶段，输出完整的该阶段 JSON。参考的页面数据只是上下文。"},
                            {"role": "user", "content": json.dumps({"stage": req.stage, "page": p["state"], "current": current, "request": req.instruction}, ensure_ascii=False)}]}
    try:
        request = urllib.request.Request("http://127.0.0.1:11434/api/chat", data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(request, timeout=100) as response:
            result = json.loads(json.load(response)["message"]["content"])
    except (OSError, ValueError, KeyError, TypeError):
        raise HTTPException(502, "本地模型未返回有效方案。请检查 Ollama 与 WORKBENCH_MODEL，或手动导入候选。")
    return validated(req.stage, result)


@app.post("/api/validate/{stage}")
def validate_candidate(stage: Literal["content", "layout", "interaction"], values: dict):
    return validated(stage, values)


if (ROOT / "dist").is_dir():
    app.mount("/", StaticFiles(directory=ROOT / "dist", html=True), name="web")
