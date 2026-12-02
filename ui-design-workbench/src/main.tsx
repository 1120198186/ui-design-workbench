import {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Badge, Button, Card, Dialog, Heading, IconButton, Select, Text, TextField, Theme} from '@radix-ui/themes'
import {ArrowRight, Check, CheckCheck, Circle, Folder, History, Layers2, LockKeyhole, Monitor, PanelTop, PanelsTopLeft, Plus, RotateCcw, SlidersHorizontal, Smartphone} from 'lucide-react'
import '@radix-ui/themes/styles.css'
import './styles.css'
import {api, stages, tabs} from './model'
import type {Page, Project, ProjectInfo, Tab, Version} from './model'
import Controls, {Field} from './Controls'
import Preview from './Preview'
import Assistant from './Assistant'

const draftKey=(id:string,rev:number)=>'ui-design-workbench:'+id+':'+rev
function loaded(p:Project) {
  const ix=Math.min(p.approved,2)
  try {
    const data=JSON.parse(sessionStorage.getItem(draftKey(p.id,p.revision)) || 'null')
    if(data && Number.isInteger(data.index) && data.index>=0 && data.index<=ix) {
      const stage=stages[data.index].key
      return {index:data.index as number,page:{...p.state,[stage]:data.values} as Page}
    }
  }catch{/* Ignore an unavailable browser store. */}
  return {index:ix,page:p.state}
}

function App() {
  const [list,setList]=useState<ProjectInfo[]>([]), [p,setP]=useState<Project|null>(null), [error,setError]=useState(''), [tab,setTab]=useState<Tab>('editor')
  const [index,setIndex]=useState(0), [draft,setDraft]=useState<Page|null>(null), [mobile,setMobile]=useState(false), [busy,setBusy]=useState(false)
  const [versions,setVersions]=useState<Version[]>([]),[newOpen,setNewOpen]=useState(false),[name,setName]=useState(''),[restoring,setRestoring]=useState<number|null>(null)
  const [canvasKey,setCanvasKey]=useState(0)
  const stage=stages[index], dirty=!!(p && draft && JSON.stringify(draft[stage.key])!==JSON.stringify(p.state[stage.key]))
  function enter(project:Project, preferred?:number) {
    const saved=loaded(project)
    setP(project);setDraft(preferred===undefined?saved.page:project.state);setIndex(preferred??saved.index);setCanvasKey(v=>v+1);setError('')
  }
  async function boot() {
    try {
      const projects=await api<ProjectInfo[]>('/projects')
      const saved=new URLSearchParams(location.search).get('project')
      const first=projects.find(x=>x.id===saved)??projects[0]
      setList(projects);enter(await api<Project>('/projects/'+first.id))
    }catch(e){setError((e as Error).message)}
  }
  useEffect(()=>{void boot()},[])
  useEffect(()=>{
    if(!p||!draft)return
    try{
      const key=draftKey(p.id,p.revision)
      if(dirty)sessionStorage.setItem(key,JSON.stringify({index,values:draft[stage.key]}))
      else sessionStorage.removeItem(key)
    }catch{/* Editing still works if storage is unavailable. */}
  },[p,draft,index,dirty,stage])
  async function work(fn:()=>Promise<void>){
    setBusy(true);setError('')
    try{await fn()}catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  if(!p||!draft)return <main className="loading" role="status">{error||'正在打开本地工作台…'}{error&&<Button onClick={boot}>重试</Button>}</main>
  const project=p, page=draft
  const activeTab=tabs.find(t=>t.id===tab)!
  const Extension=activeTab.View
  async function selectProject(id:string) {
    await work(async()=>{enter(await api<Project>('/projects/'+id));setTab('editor');history.replaceState(null,'','?project='+id)})
  }
  async function save(confirm:boolean) {
    await work(async()=>{
      const next=await api<Project>('/projects/'+project.id+'/save',{revision:project.revision,stage:stage.key,values:page[stage.key],confirm})
      sessionStorage.removeItem(draftKey(project.id,project.revision))
      enter(next,confirm?Math.min(index+1,2):index)
    })
  }
  function navigate(i:number) {
    if(i===index){setTab('editor');return}
    if(dirty&&!window.confirm('放弃本阶段尚未保存的修改，切换阶段？'))return
    setDraft(project.state);setIndex(i);setTab('editor');setError('');setCanvasKey(v=>v+1)
  }
  async function openTab(id:Tab) {
    if(id==='history')await work(async()=>{setVersions(await api('/projects/'+project.id+'/versions'));setTab(id)})
    else setTab(id)
  }
  return <><header className="appbar"><div className="brand"><span className="brand-icon"><PanelsTopLeft size={19}/></span>界面工作台</div>
    <nav className="tabs" aria-label="工作区">{tabs.map(t=><button key={t.id} className={tab===t.id?'active':''} disabled={busy} onClick={()=>openTab(t.id)}>{t.id==='editor'?<PanelTop size={15}/>:t.id==='history'?<History size={15}/>:<Layers2 size={15}/>} {t.name}</button>)}</nav>
    <div className="local"><i/>本地工作区</div></header>
    <div className="shell"><aside className="side"><div className="side-caption"><span>当前项目</span><IconButton size="1" variant="ghost" title="新建项目" aria-label="新建项目" disabled={busy} onClick={()=>{setName('');setError('');setNewOpen(true)}}><Plus size={16}/></IconButton></div>
      <Select.Root value={p.id} onValueChange={selectProject} disabled={busy}><Select.Trigger aria-label="当前项目" className="project-select"><Folder size={15}/>{p.name}</Select.Trigger><Select.Content>{list.map(x=><Select.Item key={x.id} value={x.id}>{x.name}</Select.Item>)}</Select.Content></Select.Root>
      <div className="side-caption workflow">设计流程</div>
      <nav className="steps" aria-label="设计阶段">{stages.map((s,i)=><button key={s.key} className={(i===index?'selected ':'')+(p.approved>i?'approved':'')} aria-current={i===index?'step':undefined} disabled={busy||i>p.approved} onClick={()=>navigate(i)}>
        <span className="step-icon">{p.approved>i?<Check size={13}/>:i>p.approved?<LockKeyhole size={12}/>:String(i+1)}</span>{s.name}</button>)}</nav>
      <div className="side-footer"><span>阶段进度</span><Text size="1">{p.approved} / 3</Text><progress max="3" value={p.approved}/></div>
    </aside>
    <main className="main"><div className="crumb"><Folder size={14}/>{p.name}<span>/</span>{tab==='editor'?stage.name:activeTab.name}</div>
      {error&&<div className="error" role="alert">{error}</div>}
      {Extension?<Extension project={p}/>:tab==='editor'?<>
        <div className="page-title"><div><div className="heading"><Heading as="h1" size="7">{stage.name}</Heading><Badge variant="soft" color={p.approved>index?'green':'indigo'}>{p.approved>index?'已确认':'进行中'}</Badge></div><Text as="p" color="gray" size="2">{stage.description}</Text></div>
        <Assistant key={p.id+stage.key+p.revision} stage={stage.key} project={p} page={draft} apply={setDraft}/></div>
        <div className="editor"><section className="canvas"><div className="panel-head"><span><PanelTop size={16}/>页面预览</span><div className="viewport"><button aria-label="桌面预览" aria-pressed={!mobile} onClick={()=>setMobile(false)}><Monitor size={15}/></button><button aria-label="手机预览" aria-pressed={mobile} onClick={()=>setMobile(true)}><Smartphone size={15}/></button></div></div>
          <div className="surface"><div className={'browser '+(mobile?'phone':'')}><div className="chrome"><i/><i/><i/><span>{mobile?'手机':'桌面'}预览</span></div><Preview key={canvasKey+':'+draft.interaction.behavior} page={draft} mobile={mobile}/></div></div>
          <footer className="canvas-footer"><span><Circle size={8} fill="currentColor"/>实时预览</span><a href={'?preview='+p.id} target="_blank" rel="noreferrer">打开已保存页面 ↗</a></footer>
        </section>
        <section className="inspector"><div className="panel-head"><span><SlidersHorizontal size={16}/>阶段属性</span></div><div className="controls"><Controls key={p.id+stage.key} stage={stage.key} page={draft} set={setDraft}/></div>
          <div className="save-area"><Text color="gray" size="1">{dirty?'有未保存的修改':'已保存 · v'+p.revision}</Text>
          {dirty&&index<p.approved&&<Text size="1" color="amber">保存后，后续阶段需重新确认。</Text>}
          <Button disabled={busy||(!dirty&&p.approved===3&&index===2)} onClick={()=>save(true)}>{index===2?(p.approved===3&&!dirty?'设计已确认':'确认并完成'):'确认并继续'}{index===2?<CheckCheck size={15}/>:<ArrowRight size={15}/>}</Button>
          <Button variant="surface" color="gray" disabled={busy||!dirty} onClick={()=>save(false)}>保存草稿</Button>
          </div></section></div></>:<>
        <div className="page-title"><div><Heading as="h1" size="7">版本记录</Heading><Text as="p" size="2" color="gray">每次保存与阶段确认都会留下一个可恢复的版本。</Text></div></div>
        <Card className="history">{versions.map(v=><div className="history-row" key={v.rev}><History size={18}/><div><strong>{v.note}</strong><small>{new Date(v.updated).toLocaleString('zh-CN')} · v{v.rev}</small></div>{v.rev===p.revision?<Badge>当前版本</Badge>:<Button variant="surface" size="1" disabled={busy} onClick={()=>setRestoring(v.rev)}><RotateCcw size={13}/>恢复此版</Button>}</div>)}</Card>
      </>}
    </main></div>
    <Dialog.Root open={newOpen} onOpenChange={v=>{if(!busy)setNewOpen(v)}}><Dialog.Content maxWidth="400px"><Dialog.Title>新建项目</Dialog.Title><Dialog.Description size="2">从内容结构开始，逐步完成编排与交互。</Dialog.Description>
      <form onSubmit={e=>{e.preventDefault();if(!name.trim()||busy)return;void work(async()=>{const result=await api<Project>('/projects',{name:name.trim()});setList([result,...list]);enter(result);setTab('editor');setNewOpen(false);history.replaceState(null,'','?project='+result.id)})}}>
      <Field name="项目名称"><TextField.Root autoFocus maxLength={48} value={name} onChange={e=>setName(e.target.value)}/></Field>
      {error&&<Text size="2" color="red" role="alert">{error}</Text>}
      <div className="dialog-actions"><Dialog.Close><Button type="button" variant="surface">取消</Button></Dialog.Close><Button disabled={!name.trim()||busy}>创建项目</Button></div></form>
    </Dialog.Content></Dialog.Root>
    <Dialog.Root open={restoring!==null} onOpenChange={v=>{if(!v&&!busy)setRestoring(null)}}><Dialog.Content maxWidth="400px"><Dialog.Title>恢复到 v{restoring}？</Dialog.Title><Dialog.Description>将此版本保存为新的当前版本，版本历史会保留。当前编辑草稿将由恢复内容替换。</Dialog.Description><div className="dialog-actions"><Dialog.Close><Button variant="surface">取消</Button></Dialog.Close><Button disabled={busy} onClick={()=>work(async()=>{const result=await api<Project>('/projects/'+p.id+'/versions/'+restoring+'/restore',{revision:p.revision});enter(result);setRestoring(null);setTab('editor')})}>确认恢复</Button></div></Dialog.Content></Dialog.Root>
  </>
}

function SavedPage({id}:{id:string}) {
  const [page,setPage]=useState<Page|null>(null),[error,setError]=useState('')
  useEffect(()=>{api<Project>('/projects/'+encodeURIComponent(id)).then(p=>{setPage(p.state);document.title=p.state.content.title}).catch(e=>setError(e.message))},[id])
  return <main className="standalone">{page?<Preview page={page}/>:error||'正在打开页面…'}</main>
}
const preview=new URLSearchParams(location.search).get('preview')
createRoot(document.getElementById('root')!).render(<Theme accentColor="indigo" grayColor="slate" radius="medium">{preview?<SavedPage id={preview}/>:<App/>}</Theme>)
