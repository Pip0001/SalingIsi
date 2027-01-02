import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {summary,exportCsv,matches} from '../demo/openUx.js'

const data={version:'1.5.0',id:crypto.randomUUID(),consent:true,group:'PCR',experience:'Belum',
  device:'Ponsel',feedback:'=test',ratings:Array(10).fill(3),
  tasks:Array.from({length:5},()=>({help:false,status:'Berhasil',seq:4,seconds:7}))}
test('Pengukuran tugas membedakan percobaan dan bantuan',()=>{
  const rows=summary([data,{...data,tasks:data.tasks.map(t=>({...t,help:true}))}])
  assert.equal(rows.score,'50.0')
  assert.equal(rows.rows[0].solo,1)
  assert.equal(rows.rows[0].n,2)
  assert.ok(exportCsv([data]).includes("'=test"))
  assert.equal(matches(0,'offer',{id:2,own:1,peer:2}),true)
  assert.equal(matches(1,'volunteer',{id:3}),false)
  assert.equal(matches(2,'create',{type:'survey',questions:[{type:'choice',other:true,options:['Ya','Tidak']}]}),true)
  assert.equal(matches(3,'team',{id:1,identifier:'demo-17',op:'start',name:'Lab UX'}),true)
  assert.equal(matches(4,'import',{questions:[{text:'Di mana kamu belajar?'}]}),true)
})

test('RPC anonim hanya untuk kirim, deduplikasi, validasi dan admin terdaftar',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec(`create role anon;create role authenticated;create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql as $$select '${data.id}'::uuid$$;`)
  await db.exec(await readFile('supabase/migrations/202701020001_open_ux.sql','utf8'))
  await db.exec(await readFile('supabase/migrations/202701020003_ux_sessions.sql','utf8'))
  await db.exec(await readFile('supabase/migrations/202701020004_ux_batch_delete.sql','utf8'))
  const batch=async targets=>(await db.query('select public.si_ux_admin_delete_many($1::jsonb) ok',[JSON.stringify(targets)])).rows[0].ok
  const adminDelete = (id,time) => db.query('select public.si_ux_admin_delete($1,$2) deleted',[id,time])
  await db.exec('set role anon')
  await assert.rejects(batch([]),/permission denied/)
  await assert.rejects(adminDelete(data.id,new Date().toISOString()), /permission denied/)
  const submit=p=>db.query('select public.si_ux_submit($1::jsonb)',[JSON.stringify(p)])
  await assert.rejects(submit({...data,consent:false}))
  await assert.rejects(submit({...data,ratings:[0]}))
  await assert.rejects(submit({...data,email:'not-allowed'}))
  const receipt=(await submit(data)).rows[0].si_ux_submit
  assert.equal((await submit(data)).rows[0].si_ux_submit,receipt)
  await assert.rejects(db.exec('select * from si_ux.sessions'))
  await assert.rejects(db.exec('select public.si_ux_report()'))
  await db.exec('set role authenticated')
  await assert.rejects(db.exec('select public.si_ux_report()'))
  await db.exec(`reset role; insert into auth.users values ('${data.id}','admin@example.org',null);
    insert into si_ux.admins values ('admin@example.org');set role authenticated`)
  await assert.rejects(db.exec('select public.si_ux_report()'))
  await assert.rejects(batch([]),/access denied/)
  await assert.rejects(adminDelete(data.id,new Date().toISOString()), /access denied/)
  await db.exec('reset role;update auth.users set email_confirmed_at=now();set role authenticated')
  const report=await db.query('select public.si_ux_report() entries')
  const {received,...entry} = report.rows[0].entries[0]
  assert.deepEqual(entry,data)
  assert.ok(Date.parse(received))
  assert.equal((await adminDelete(data.id,'2001-01-01T00:00:00Z')).rows[0].deleted,false)
  await db.exec('set role anon')
  const other=crypto.randomUUID()
  await submit({...data,id:other})
  await db.exec('set role authenticated')
  assert.equal((await adminDelete(data.id,received)).rows[0].deleted,true)
  assert.equal((await adminDelete(data.id,received)).rows[0].deleted,false)
  const remaining=(await db.query('select public.si_ux_report() entries')).rows[0].entries
  assert.deepEqual(remaining.map(s=>s.id),[other])
  await db.exec('set role anon')
  await submit(data)
  const newReceipt=(await submit(data)).rows[0].si_ux_submit
  await db.exec('set role anon')
  const remove=code=>db.query('select public.si_ux_delete($1) deleted',[code])
  assert.equal((await remove(data.id)).rows[0].deleted,false)
  assert.equal((await remove(receipt)).rows[0].deleted,false)
  assert.equal((await remove(newReceipt)).rows[0].deleted,true)
  await submit({...data,id:crypto.randomUUID()})
  await submit({...data,id:crypto.randomUUID()})
  await db.exec('set role authenticated')
  const list=async ()=>(await db.query('select public.si_ux_report() entries')).rows[0].entries
  const targets=(await list()).map(s=>({session_id:s.id,sent_at:s.received}))
  await assert.rejects(batch([]),/invalid selection/)
  await assert.rejects(batch(Array(101).fill(targets[0])),/invalid selection/)
  assert.equal(await batch([targets[0],targets[0]]),false)
  assert.equal(await batch([targets[0],{...targets[1],sent_at:'2000-01-01Z'}]),false)
  assert.equal((await list()).length,3)
  assert.equal(await batch([targets[0],targets[2]]),true)
  assert.deepEqual((await list()).map(s=>s.id),[targets[1].session_id])
})

test('Konfigurasi halaman publik tidak boleh memuat secret',async()=>{
  const c=JSON.parse(await readFile('public/ux-config.json','utf8'))
  assert.deepEqual(Object.keys(c).sort(),['publishableKey','url'])
  if (c.url || c.publishableKey) {
    assert.match(c.url,/^https:\/\/[a-z0-9-]+\.supabase\.co$/)
    assert.match(c.publishableKey,/^sb_publishable_[\w-]+$/)
  }
})
