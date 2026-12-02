import {useState} from 'react'
import type {ReactNode} from 'react'
import {Button, IconButton, Select, TextArea, TextField} from '@radix-ui/themes'
import {ArrowDown, ArrowUp, Plus, Trash2} from 'lucide-react'
import type {Page, Stage} from './model'
export function Field({name,children}: {name:string;children:ReactNode}) {
  return <label className="field"><span>{name}</span>{children}</label>
}
function Choice<T extends string>({label,value,options,change}: {label:string;value:T;options:[T,string][];change:(v:T)=>void}) {
  return <Field name={label}><Select.Root value={value} onValueChange={v=>change(v as T)}><Select.Trigger aria-label={label}/><Select.Content>{options.map(([v,n])=><Select.Item key={v} value={v}>{n}</Select.Item>)}</Select.Content></Select.Root></Field>
}
export default function Controls({stage,page,set}: {stage:Stage;page:Page;set:(p:Page)=>void}) {
  const {content,layout,interaction} = page
  const [selected,setSelected] = useState(0)
  const index = Math.min(selected,content.items.length-1)
  const item = content.items[index]
  const editContent=(v:Partial<Page['content']>)=>set({...page,content:{...content,...v}})
  const editLayout=(v:Partial<Page['layout']>)=>set({...page,layout:{...layout,...v}})
  const editInteraction=(v:Partial<Page['interaction']>)=>set({...page,interaction:{...interaction,...v}})
  function editItem(v:Partial<typeof item>) {editContent({items:content.items.map((x,i)=>i===index?{...x,...v}:x)})}
  function move(delta:number) {
    const items=[...content.items], next=index+delta
    ;[items[index],items[next]]=[items[next],items[index]]
    editContent({items});setSelected(next)
  }
  if(stage==='layout')return <>
    <Choice label="内容布局" value={layout.arrangement} options={ [['list','纵向列表'],['grid','双列网格']] } change={arrangement=>editLayout({arrangement})}/>
    <Choice label="条目间距" value={layout.spacing} options={ [['comfortable','宽松'],['compact','紧凑']] } change={spacing=>editLayout({spacing})}/>
    <Choice label="标题对齐" value={layout.heading} options={ [['left','左对齐'],['center','居中']] } change={heading=>editLayout({heading})}/>
  </>
  if(stage==='interaction')return <>
    <Choice label="详情展示" value={interaction.behavior} options={ [['inline','原位展开'],['dialog','弹窗详情']] } change={behavior=>editInteraction({behavior})}/>
    <Field name="操作文字"><TextField.Root value={interaction.label} maxLength={16} onChange={e=>editInteraction({label:e.target.value})}/></Field>
  </>
  return <>
    <Field name="页面标题"><TextField.Root value={content.title} maxLength={100} onChange={e=>editContent({title:e.target.value})}/></Field>
    <Field name="页面说明"><TextArea value={content.subtitle} maxLength={500} onChange={e=>editContent({subtitle:e.target.value})}/></Field>
    <div className="rule"/><Choice label="编辑条目" value={String(index)} options={content.items.map((x,i)=>[String(i),(i+1)+'. '+(x.title||'未命名')])} change={v=>setSelected(Number(v))}/>
    <Field name="条目标题"><TextField.Root value={item.title} maxLength={100} onChange={e=>editItem({title:e.target.value})}/></Field>
    <Field name="详情正文"><TextArea value={item.body} maxLength={1200} onChange={e=>editItem({body:e.target.value})}/></Field>
    <div className="toolbar"><Button variant="soft" size="1" disabled={content.items.length>=12} onClick={()=>{editContent({items:[...content.items,{title:'新条目',body:''}]});setSelected(content.items.length)}}><Plus size={13}/>添加</Button>
      <IconButton title="上移条目" aria-label="上移条目" variant="ghost" disabled={index===0} onClick={()=>move(-1)}><ArrowUp size={14}/></IconButton>
      <IconButton title="下移条目" aria-label="下移条目" variant="ghost" disabled={index===content.items.length-1} onClick={()=>move(1)}><ArrowDown size={14}/></IconButton>
      <IconButton title="删除条目" aria-label="删除条目" variant="ghost" color="red" disabled={content.items.length<2} onClick={()=>editContent({items:content.items.filter((_,i)=>i!==index)})}><Trash2 size={14}/></IconButton>
    </div>
  </>
}
