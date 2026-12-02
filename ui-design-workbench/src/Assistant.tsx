import {useState} from 'react'
import {Button, Dialog, Text, TextArea} from '@radix-ui/themes'
import {Copy, Sparkles} from 'lucide-react'
import {api, stages} from './model'
import type {Page, Project, Stage} from './model'
import {Field} from './Controls'
const options: Record<Stage,string> = {
  content:'title、subtitle 为字符串；items 为 1 至 12 个含 title 和 body 的对象。',
  layout:'arrangement: list | grid；spacing: compact | comfortable；heading: left | center。',
  interaction:'behavior: inline | dialog；label 为 1 至 16 个字符。',
}
export default function Assistant({project,page,stage,apply}: {project:Project;page:Page;stage:Stage;apply:(p:Page)=>void}) {
  const [open,setOpen]=useState(false), [instruction,setInstruction]=useState(''), [json,setJson]=useState(''), [message,setMessage]=useState(''), [busy,setBusy]=useState(false)
  const name=stages.find(s=>s.key===stage)!.name
  const prompt=['你是 UI 设计助理。本轮仅编辑「'+name+'」。返回该阶段完整 JSON 对象。',options[stage],'当前页面供参考：'+JSON.stringify(page),'修改要求：'+instruction].join('\n')
  async function generate() {
    setBusy(true);setMessage('')
    try {const result=await api('/projects/'+project.id+'/proposal',{revision:project.revision,stage,values:page[stage],instruction});setJson(JSON.stringify(result,null,2));setMessage('候选已生成，可载入画布预览。')}
    catch(e){setMessage((e as Error).message)}finally{setBusy(false)}
  }
  async function load() {
    setBusy(true);setMessage('')
    try {const values=await api('/validate/'+stage,JSON.parse(json));apply({...page,[stage]:values});setOpen(false)}
    catch(e){setMessage(e instanceof SyntaxError?'请输入有效的 JSON 对象。':(e as Error).message)}finally{setBusy(false)}
  }
  return <Dialog.Root open={open} onOpenChange={v=>{if(!busy){setOpen(v);setMessage('')}}}>
    <Dialog.Trigger><Button variant="soft"><Sparkles size={15}/>AI 辅助</Button></Dialog.Trigger>
    <Dialog.Content maxWidth="530px"><Dialog.Title>AI 辅助 · {name}</Dialog.Title>
      <Dialog.Description size="2" color="gray">生成或粘贴当前阶段的候选方案，载入画布后可以继续微调。</Dialog.Description>
      <Field name="本轮修改要求"><TextArea placeholder="描述希望调整的细节…" maxLength={2000} value={instruction} onChange={e=>setInstruction(e.target.value)}/></Field>
      <div className="toolbar"><Button type="button" disabled={busy||!instruction.trim()} onClick={generate}><Sparkles size={14}/>{busy?'处理中…':'本地模型生成'}</Button>
      <Button variant="surface" disabled={busy||!instruction.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setMessage('提示词已复制，可交给你使用的 AI。')}catch{setMessage('浏览器未允许复制，请在本地浏览器中打开工作台。')}}}><Copy size={14}/>复制提示词</Button></div>
      <Field name="候选 JSON"><TextArea className="json" rows={7} placeholder={JSON.stringify(page[stage],null,2)} value={json} onChange={e=>setJson(e.target.value)}/></Field>
      {message&&<Text as="p" size="2" role="status">{message}</Text>}
      <div className="dialog-actions"><Dialog.Close><Button variant="surface" disabled={busy}>取消</Button></Dialog.Close><Button disabled={!json.trim()||busy} onClick={load}>载入画布</Button></div>
    </Dialog.Content>
  </Dialog.Root>
}
