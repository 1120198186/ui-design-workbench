import type {ComponentType} from "react"
export type Page = {
  content: {title: string; subtitle: string; items: {title: string; body: string}[]}
  layout: {arrangement: 'list' | 'grid'; spacing: 'compact' | 'comfortable'; heading: 'left' | 'center'}
  interaction: {behavior: 'inline' | 'dialog'; label: string}
}
export type Stage = keyof Page
export type Project = {id: string; name: string; state: Page; approved: number; revision: number; updated: string}
export type ProjectInfo = Pick<Project, 'id' | 'name' | 'updated'>
export type Version = {rev: number; note: string; updated: string}
export const stages = [
  {key: 'content', name: '内容结构', description: '整理页面标题、说明与内容条目。'},
  {key: 'layout', name: '页面编排', description: '用相同内容比较布局、间距与标题对齐方式。'},
  {key: 'interaction', name: '交互状态', description: '设定详情的打开方式，在画布中体验操作反馈。'},
] as const
export type WorkbenchTab = {id:string; name:string; View?:ComponentType<{project:Project}>}
const extensions = import.meta.glob<{default: Required<WorkbenchTab>}>('./tabs/*.tsx', {eager:true})
export const tabs: WorkbenchTab[] = [
  {id:'editor', name:'设计工作台'},
  {id:'history', name:'版本记录'},
  ...Object.values(extensions).map(module=>module.default),
]
export type Tab = string
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch('/api' + path, body === undefined ? {} : {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)})
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw Error(typeof data.detail === 'string' ? data.detail : '保存内容无效，请检查必填字段和字数。')
  }
  return res.json()
}
