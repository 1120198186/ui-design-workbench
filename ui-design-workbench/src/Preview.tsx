import {useState} from 'react'
import {Button, Card, Dialog, Heading, Text} from '@radix-ui/themes'
import {ArrowDownRight, BookOpen, ChevronDown, X} from 'lucide-react'
import type {Page} from './model'

export default function Preview({page, mobile=false}: {page:Page; mobile?:boolean}) {
  const [opened, setOpened] = useState<number | null>(null)
  const {content,layout,interaction} = page
  const active = opened === null ? null : content.items[opened]
  const modal = interaction.behavior === 'dialog'
  return <article className={'sample '+ (mobile?'mobile ':'')+layout.spacing}>
    <header style={{textAlign:layout.heading}}><Heading as="h2" size="7">{content.title}</Heading>
      {content.subtitle && <Text as="p" size="2" color="gray">{content.subtitle}</Text>}
    </header>
    <div className={'sample-items '+layout.arrangement}>{content.items.map((item,i)=>
      <Card key={i} className="sample-card"><div className="sample-row"><span className="item-icon"><BookOpen size={18}/></span><Heading size="3" as="h3">{item.title}</Heading>
        <Button variant="ghost" size="1" aria-expanded={!modal && opened===i} onClick={()=>setOpened(opened===i ? null : i)}>{opened===i && !modal?'收起':interaction.label}{modal?<ArrowDownRight size={13}/>:<ChevronDown size={13}/>}</Button>
      </div>{opened===i && !modal && <Text className="item-body" size="2" color="gray" as="p">{item.body || '暂无说明'}</Text>}</Card>
    )}</div>
    <Dialog.Root open={!!active && modal} onOpenChange={v=>{if(!v)setOpened(null)}}><Dialog.Content maxWidth="420px">
      <Dialog.Title>{active?.title}</Dialog.Title><Dialog.Description>{active?.body || '暂无说明'}</Dialog.Description>
      <Dialog.Close><Button variant="soft" mt="4"><X size={14}/>关闭</Button></Dialog.Close>
    </Dialog.Content></Dialog.Root>
  </article>
}
