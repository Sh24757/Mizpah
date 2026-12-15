// Loaded only after explicit opt-in. No site data or credentials enter the prompt.
let model,Streamer;
const post=data=>self.postMessage(data);
async function load(){
 const {pipeline,env,TextStreamer}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js");
 env.allowLocalModels=false;
 env.backends.onnx.wasm.numThreads=1;
 Streamer=TextStreamer;
 model=await pipeline("text-generation","onnx-community/Qwen2.5-0.5B-Instruct",{
   device:"wasm",dtype:"q8",progress_callback:p=>{
     if(p.status==="progress"&&p.file?.endsWith(".onnx"))post({loaded:Math.round(p.loaded/1e6)});
   }
 });
 post({ready:true});
}
const history=[];
self.onmessage=async({data})=>{
 try{
  if(data.load)return await load();
  if(data.reset){history.length=0;return}
  const turn={role:"user",content:data.text};
  const system={role:"system",content:"你是弥斯迦游戏网站的向导忧灵。用简短自然的中文回答，安静，偶尔冷幽默。不会的就说不知道。不能查询账号、代操作或编造故事设定。2D训练场可练跳跃，2.5D训练场可前后走位。好友页可私聊、寄信和赠送源晶。"};
  let count=0;
  const streamer=new Streamer(model.tokenizer,{skip_prompt:true,skip_special_tokens:true,
    token_callback_function:()=>count++,callback_function:chunk=>post({chunk})});
  const [result]=await model([system,...history,turn],{streamer,max_new_tokens:96,do_sample:false,return_full_text:false});
  const text=result.generated_text;
  if(typeof text==="string"&&text.trim()){
   history.push(turn,{role:"assistant",content:text});if(history.length>4)history.splice(0,2);
  }
  post({done:true,count});
 }catch(e){post({error:true});}
};