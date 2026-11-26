import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import client from 'prom-client'
import { targetForPath } from './routing.js'

const app=express(); app.use(cors()); app.use(express.json())
client.collectDefaultMetrics()
const log=(level,msg,extra={})=>console.log(JSON.stringify({level,msg,service:'api-gateway',time:new Date().toISOString(),...extra}))
const targets={
  users:process.env.USER_SERVICE_URL||'http://user-service:3000',
  products:process.env.PRODUCT_SERVICE_URL||'http://product-service:3000',
  carts:process.env.CART_SERVICE_URL||'http://cart-service:3000',
  orders:process.env.ORDER_SERVICE_URL||'http://order-service:3000',
  payments:process.env.PAYMENT_SERVICE_URL||'http://payment-service:3000',
  notifications:process.env.NOTIFICATION_SERVICE_URL||'http://notification-service:3000'
}
async function proxy(req,res,target){try{const url=target+req.originalUrl;const response=await fetch(url,{method:req.method,headers:{'content-type':'application/json',...(req.headers.authorization?{authorization:req.headers.authorization}:{})},body:['GET','HEAD'].includes(req.method)?undefined:JSON.stringify(req.body)});const text=await response.text();res.status(response.status).type(response.headers.get('content-type')||'application/json').send(text)}catch(e){log('error','Upstream unavailable',{error:e.message});res.status(503).json({error:'Upstream unavailable'})}}
app.get('/health',(_,r)=>r.json({status:'ok',service:'api-gateway'}))
app.get('/ready',(_,r)=>r.json({status:'ready'}))
app.get('/metrics',async(_,r)=>{r.set('Content-Type',client.register.contentType);r.send(await client.register.metrics())})
app.all('/api/*', (req, res, next) => {
  const target = targetForPath(req.path, targets)
  target ? proxy(req, res, target) : next()
})
app.use((_,r)=>r.status(404).json({error:'Not found'}))
const port=process.env.PORT||3000
app.listen(port,()=>log('info','Gateway listening',{port}))
