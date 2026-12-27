import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {rm} from 'node:fs/promises';
import {WebSocket} from 'ws';

const port=4317,base=`http://127.0.0.1:${port}`,dbFile='/tmp/krikbuzz-contract-test.sqlite';let child;
before(async()=>{await rm(dbFile,{force:true});child=spawn(process.execPath,['src/index.js'],{cwd:new URL('..',import.meta.url).pathname,env:{...process.env,PORT:String(port),DB_FILE:dbFile,JWT_SECRET:'test-secret'},stdio:'ignore'});for(let i=0;i<60;i++){try{const r=await fetch(`${base}/api/health`);if(r.ok)return;}catch{}await new Promise(r=>setTimeout(r,250));}throw new Error('API did not start');});
after(async()=>{child?.kill('SIGTERM');await rm(dbFile,{force:true});});
test('health contract',async()=>{const r=await fetch(`${base}/api/health`);assert.deepEqual(await r.json(),{status:'ok'});});
test('signup returns a fan bearer token',async()=>{const r=await fetch(`${base}/api/auth/signup`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'fan@example.test',password:'password123',name:'Test Fan'})});assert.equal(r.status,201);const j=await r.json();assert.ok(j.token);assert.equal(j.user.role,'fan');});
test('demo match and sequence replay endpoint exist',async()=>{const r=await fetch(`${base}/api/matches/demo/balls?since=0`);assert.equal(r.status,200);assert.ok(Array.isArray((await r.json()).balls));});
test('websocket sends sequenced ball events',async()=>{await new Promise((resolve,reject)=>{const ws=new WebSocket(`ws://127.0.0.1:${port}/ws?matchId=demo&since=0`);const timer=setTimeout(()=>{ws.close();reject(new Error('No simulated ball arrived within 5 seconds'));},5000);ws.on('message',data=>{const m=JSON.parse(data.toString());if(m.type==='ball'&&Number.isInteger(m.seq)){clearTimeout(timer);ws.close();resolve();}});ws.on('error',reject);});});
