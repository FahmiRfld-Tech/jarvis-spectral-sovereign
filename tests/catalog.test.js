import test from 'node:test';import assert from 'node:assert/strict';import {parseWake,fallbackAnswer} from '../src/catalog.js';import handler from '../api/chat.js';
test('wake word and simultaneous query',()=>{assert.deepEqual(parseWake('Jarvis, jelaskan smart farming'),{wake:true,query:'jelaskan smart farming'});assert.equal(parseWake('Jarvis').query,'');assert.equal(parseWake('jarfis hai').wake,true);assert.equal(parseWake('hello').wake,false)});
test('fallback is honest and bilingual',()=>{assert.equal(fallbackAnswer('jelaskan smart farming').product,'smart-farming');assert.match(fallbackAnswer('explain quantum computing').answer,/cloud AI is not available/);assert.equal(fallbackAnswer('jelaskan apa saja').source,'DEMO')});
function response(){return {result:null,setHeader(){},status(n){this.code=n;return this},json(j){this.result=j;return this}}}
test('API validates request',async()=>{const r=response();await handler({method:'POST',headers:{host:'test'},body:{query:'  '}},r);assert.equal(r.code,400)});
test('API demo mode without key',async()=>{const r=response();await handler({method:'POST',headers:{host:'test'},body:{query:'Smart Farming'}},r);assert.equal(r.code,200);assert.equal(r.result.product,'smart-farming')});

test('Luna request is bounded and secret stays server-side',async()=>{
 const originalFetch=globalThis.fetch, originalKey=process.env.OPENAI_API_KEY;
 process.env.OPENAI_API_KEY='test-server-only';
 try {
  let sent;
  globalThis.fetch=async(url,options)=>{sent={url,options,body:JSON.parse(options.body)};return {ok:true,json:async()=>({output:[{type:'message',role:'assistant',content:[{type:'output_text',text:'Baik, Sir.'}]}]})}};
  const r=response();await handler({method:'POST',headers:{host:'test','x-forwarded-for':'luna-test'},body:{query:'apa itu AI',history:Array.from({length:8},()=>({role:'user',content:'a'.repeat(2000)}))}},r);
  assert.equal(r.code,200);assert.equal(r.result.source,'OPENAI_LUNA');assert.equal(r.result.answer,'Baik, Sir.');
  assert.equal(sent.url,'https://api.openai.com/v1/responses');
  assert.equal(sent.body.model,'gpt-6-luna');assert.equal(sent.body.max_output_tokens,180);assert.equal(sent.body.reasoning.effort,'none');assert.equal(sent.body.store,false);assert.equal(sent.body.input.length,5);assert.equal(sent.body.input[0].content.length,400);assert.equal(sent.body.tools,undefined);
  assert.equal(JSON.stringify(r.result).includes('test-server-only'),false);
 }finally{globalThis.fetch=originalFetch;if(originalKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=originalKey}
});
test('Luna provider error does not retry or escalate model',async()=>{
 const originalFetch=globalThis.fetch,originalKey=process.env.OPENAI_API_KEY;process.env.OPENAI_API_KEY='test-only';let calls=0;
 try{globalThis.fetch=async()=>{calls++;return {ok:false,status:429}};const r=response();await handler({method:'POST',headers:{host:'test','x-forwarded-for':'luna-fail'},body:{query:'apa itu AI'}},r);assert.equal(r.result.source,'DEMO');assert.equal(calls,1)}finally{globalThis.fetch=originalFetch;if(originalKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=originalKey}
});

test('Gemini 3.5 Flash-Lite uses free-tier-capable text-only settings',async()=>{
 const originalFetch=globalThis.fetch,originalKey=process.env.GEMINI_API_KEY,originalOpenAI=process.env.OPENAI_API_KEY,originalModel=process.env.GEMINI_MODEL;
 process.env.GEMINI_API_KEY='test-only';delete process.env.OPENAI_API_KEY;delete process.env.GEMINI_MODEL;
 try{let sent;globalThis.fetch=async(url,options)=>{sent={url,body:JSON.parse(options.body),headers:options.headers};return {ok:true,json:async()=>({candidates:[{content:{parts:[{thought:true,text:'hidden thought'},{text:'Siap, Sir.'}]}}]})}};
 const r=response();await handler({method:'POST',headers:{host:'test','x-forwarded-for':'gemini-test'},body:{query:'Jelaskan sensor'}},r);
 assert.equal(r.result.source,'GEMINI');assert.equal(r.result.answer,'Siap, Sir.');assert.match(sent.url,/gemini-3\.5-flash-lite:generateContent$/);assert.equal(sent.body.generationConfig.maxOutputTokens,180);assert.equal(sent.body.generationConfig.temperature,undefined);assert.equal(sent.body.tools,undefined);
 }finally{globalThis.fetch=originalFetch;for(const [key,value] of [['GEMINI_API_KEY',originalKey],['OPENAI_API_KEY',originalOpenAI],['GEMINI_MODEL',originalModel]]){if(value===undefined)delete process.env[key];else process.env[key]=value}}
});
