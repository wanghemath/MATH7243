
(function(){
  function linspace(a,b,n){ const out=[]; for(let i=0;i<n;i++) out.push(a+(b-a)*i/(n-1)); return out; }
  function randn(seed){ let x = Math.sin(seed) * 10000; return x - Math.floor(x); }
  function normal(seed){ let u=randn(seed)+1e-9, v=randn(seed+100)+1e-9; return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
  const layoutBase = {margin:{l:45,r:20,t:35,b:45}, font:{family:'system-ui, -apple-system, Segoe UI, sans-serif'}};
  function setup(el, title){
    el.innerHTML = '<div class="ml-controls"></div><div class="ml-plot" style="height:360px;"></div>';
    const controls = el.querySelector('.ml-controls');
    const plot = el.querySelector('.ml-plot');
    controls.innerHTML = '<strong>'+title+'</strong>';
    return {controls, plot};
  }
  function demoPipeline(el){
    const {controls, plot} = setup(el, 'ML workflow: data → model → loss → optimization → prediction');
    const nodes = ['Data','Features','Model','Loss','Optimizer','Prediction','Evaluation'];
    const x = [0,1,2,3,4,5,6], y = [0,0,0,0,0,0,0];
    const shapes=[];
    for(let i=0;i<nodes.length;i++) shapes.push({type:'rect', x0:x[i]-0.36, x1:x[i]+0.36, y0:-0.18, y1:0.18, line:{width:1}, fillcolor:'rgba(36,99,235,.10)'});
    for(let i=0;i<nodes.length-1;i++) shapes.push({type:'line', x0:x[i]+0.36, x1:x[i+1]-0.36, y0:0, y1:0, line:{width:2}});
    Plotly.newPlot(plot, [{x, y, mode:'text', text:nodes, textfont:{size:14}, hoverinfo:'skip'}], {...layoutBase, title:'A common structure behind every chapter', xaxis:{visible:false}, yaxis:{visible:false, range:[-.5,.5]}, shapes}, {responsive:true});
  }
  function demoLinear(el){
    const {controls, plot} = setup(el, 'Interactive least-squares line');
    controls.innerHTML += '<label>slope <input type="range" min="0" max="4" step="0.05" value="1.8" class="slope"></label><label>intercept <input type="range" min="-2" max="4" step="0.05" value="1.0" class="intercept"></label><span class="readout"></span>';
    const xs = linspace(0,10,35); const ys = xs.map((x,i)=>1.0+1.8*x+normal(i+3)*1.6);
    function draw(){
      const m = +controls.querySelector('.slope').value, b=+controls.querySelector('.intercept').value;
      const lineX=[0,10], lineY=lineX.map(x=>b+m*x);
      const rss = ys.reduce((s,y,i)=>s + Math.pow(y-(b+m*xs[i]),2),0);
      controls.querySelector('.readout').textContent = 'RSS = '+rss.toFixed(2);
      Plotly.react(plot, [
        {x:xs,y:ys,mode:'markers',name:'training data'},
        {x:lineX,y:lineY,mode:'lines',name:'model'}
      ], {...layoutBase, title:'Change parameters and watch the loss', xaxis:{title:'x'}, yaxis:{title:'y'}}, {responsive:true});
    }
    controls.querySelectorAll('input').forEach(inp=>inp.addEventListener('input', draw)); draw();
  }
  function demoLogistic(el){
    const {controls, plot} = setup(el, 'Linear classification boundary');
    controls.innerHTML += '<label>threshold <input type="range" min="0.1" max="0.9" step="0.01" value="0.5" class="thr"></label><span class="readout"></span>';
    const x1=[], x2=[], cls=[]; for(let i=0;i<120;i++){ let a=normal(i)*1.1, b=normal(i+200)*1.1; let z=1.3*a-0.9*b+normal(i+300)*.7; x1.push(a); x2.push(b); cls.push(z>0?1:0); }
    function draw(){
      const t = +controls.querySelector('.thr').value; const logit = Math.log(t/(1-t));
      const xline=[-3,3], yline=xline.map(x=>(1.3*x-logit)/0.9);
      controls.querySelector('.readout').textContent = 'decision: P(y=1|x) ≥ '+t.toFixed(2);
      Plotly.react(plot, [
        {x:x1.filter((_,i)=>cls[i]===0), y:x2.filter((_,i)=>cls[i]===0), mode:'markers', name:'class 0'},
        {x:x1.filter((_,i)=>cls[i]===1), y:x2.filter((_,i)=>cls[i]===1), mode:'markers', name:'class 1'},
        {x:xline, y:yline, mode:'lines', name:'boundary'}
      ], {...layoutBase, title:'Logistic/softmax geometry begins with a linear score', xaxis:{title:'x1'}, yaxis:{title:'x2'}}, {responsive:true});
    }
    controls.querySelector('.thr').addEventListener('input', draw); draw();
  }
  function demoLoss(el){
    const {controls, plot} = setup(el, 'Loss surface and descent path');
    const xs=linspace(-3,3,60), ys=linspace(-3,3,60);
    const z=ys.map(y=>xs.map(x=>(x-1)*(x-1)+0.7*(y+1)*(y+1)+0.4*Math.sin(2*x+y)));
    let px=[], py=[], pz=[], x=-2.5, y=2.4;
    for(let k=0;k<22;k++){ let gx=2*(x-1)+0.8*Math.cos(2*x+y), gy=1.4*(y+1)+0.4*Math.cos(2*x+y); x-=0.18*gx; y-=0.18*gy; px.push(x); py.push(y); pz.push((x-1)*(x-1)+0.7*(y+1)*(y+1)+0.4*Math.sin(2*x+y)); }
    Plotly.newPlot(plot, [
      {x:xs,y:ys,z:z,type:'surface',opacity:.78,showscale:false,name:'loss'},
      {x:px,y:py,z:pz,mode:'lines+markers',type:'scatter3d',name:'descent path'}
    ], {...layoutBase, title:'Gradient descent follows the local slope', scene:{xaxis:{title:'θ1'}, yaxis:{title:'θ2'}, zaxis:{title:'J(θ)'}}}, {responsive:true});
  }
  function demoCNN(el){
    const {controls, plot} = setup(el, 'Convolution filter intuition');
    controls.innerHTML += '<select class="filter"><option value="edge">edge detector</option><option value="blur">blur-like kernel</option><option value="sharpen">sharpen</option></select>';
    const img = [[0,0,0,0,0,0,0],[0,1,1,1,0,0,0],[0,1,0,1,0,1,0],[0,1,1,1,0,1,0],[0,0,0,0,0,1,0],[0,1,1,1,1,1,0],[0,0,0,0,0,0,0]];
    const kernels={edge:[[0,-1,0],[-1,4,-1],[0,-1,0]], blur:[[1/9,1/9,1/9],[1/9,1/9,1/9],[1/9,1/9,1/9]], sharpen:[[0,-1,0],[-1,5,-1],[0,-1,0]]};
    function conv(k){ let out=[]; for(let i=1;i<img.length-1;i++){ let row=[]; for(let j=1;j<img[0].length-1;j++){ let s=0; for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) s+=img[i+a][j+b]*k[a+1][b+1]; row.push(s);} out.push(row);} return out;}
    function draw(){ const k=kernels[controls.querySelector('.filter').value]; Plotly.react(plot, [
      {z:img,type:'heatmap',showscale:false,xaxis:'x',yaxis:'y',name:'input'},
      {z:k,type:'heatmap',showscale:false,xaxis:'x2',yaxis:'y2',name:'kernel'},
      {z:conv(k),type:'heatmap',showscale:false,xaxis:'x3',yaxis:'y3',name:'feature map'}
    ], {...layoutBase, title:'Input image, kernel, and output feature map', grid:{rows:1,columns:3,pattern:'independent'}, xaxis:{title:'input'}, xaxis2:{title:'kernel'}, xaxis3:{title:'feature map'}}, {responsive:true});}
    controls.querySelector('select').addEventListener('change', draw); draw();
  }
  function demoRNN(el){
    const {controls, plot} = setup(el, 'Unrolled recurrent computation');
    controls.innerHTML += '<label>time step <input type="range" min="1" max="6" step="1" value="3" class="step"></label><span class="readout"></span>';
    function draw(){ const T=+controls.querySelector('.step').value; controls.querySelector('.readout').textContent='showing t = 1,…,'+T; let x=[], y=[], text=[]; for(let t=1;t<=6;t++){ x.push(t); y.push(0); text.push(t<=T?'h_'+t:''); }
      const colors=x.map(t=>t<=T?1:0);
      Plotly.react(plot, [{x,y,mode:'markers+text+lines',text:text,textposition:'top center',marker:{size:38,color:colors,colorscale:[[0,'#d1d5db'],[1,'#2563eb']],showscale:false}, line:{width:2}, hovertemplate:'hidden state at time %{x}<extra></extra>'}], {...layoutBase, title:'RNNs reuse the same update across time', xaxis:{title:'time',dtick:1,range:[0.5,6.5]}, yaxis:{visible:false, range:[-.5,.5]}}, {responsive:true}); }
    controls.querySelector('input').addEventListener('input', draw); draw();
  }
  function demoPCA(el){
    const {controls, plot} = setup(el, 'PCA as projection onto a best direction');
    const x=[], y=[]; for(let i=0;i<120;i++){ let a=normal(i), b=.25*normal(i+200); x.push(2*a+b); y.push(a-b); }
    Plotly.newPlot(plot, [{x,y,mode:'markers',name:'data'}, {x:[-5,5], y:[-2.5,2.5], mode:'lines', name:'first PC direction'}], {...layoutBase, title:'A low-dimensional axis captures most variation', xaxis:{title:'feature 1'}, yaxis:{title:'feature 2'}}, {responsive:true});
  }
  function demoClustering(el){
    const {controls, plot} = setup(el, 'Cluster structure depends on geometry');
    const xs=[], ys=[], c=[]; for(let k=0;k<3;k++){ for(let i=0;i<45;i++){ xs.push((k-1)*2.3+normal(k*100+i)*.45); ys.push((k%2)*1.4+normal(k*100+i+20)*.45); c.push(k); }}
    Plotly.newPlot(plot, [{x:xs,y:ys,mode:'markers',marker:{color:c,colorscale:'Viridis',showscale:false},name:'points'}], {...layoutBase, title:'Unsupervised learning seeks hidden structure', xaxis:{title:'x1'}, yaxis:{title:'x2'}}, {responsive:true});
  }
  function demoAttention(el){
    const {controls, plot} = setup(el, 'Attention weights as learned similarities');
    const words=['machine','learning','uses','data','to','predict'];
    const z=words.map((w,i)=>words.map((v,j)=>Math.exp(-Math.abs(i-j)) + (i===5 && j===3 ? .8 : 0)));
    Plotly.newPlot(plot, [{z, x:words, y:words, type:'heatmap'}], {...layoutBase, title:'A toy attention matrix', xaxis:{title:'keys'}, yaxis:{title:'queries'}}, {responsive:true});
  }
  function render(el){
    if(!window.Plotly){ el.innerHTML = '<p>Plotly.js did not load. Check internet access or replace the CDN link with a local Plotly file.</p>'; return; }
    const demo = el.dataset.demo || 'pipeline';
    if(['linear-regression','residuals','regularization','scatter','geometry'].includes(demo)) return demoLinear(el);
    if(['logistic-boundary','gda','metrics','naive-bayes','svm-margin'].includes(demo)) return demoLogistic(el);
    if(['loss-surface','bias-variance','computational-graph','neural-network'].includes(demo)) return demoLoss(el);
    if(['cnn-filter'].includes(demo)) return demoCNN(el);
    if(['rnn-unroll'].includes(demo)) return demoRNN(el);
    if(['pca','spectral','gmm'].includes(demo)) return demoPCA(el);
    if(['clustering','knn','tree-split'].includes(demo)) return demoClustering(el);
    if(['attention'].includes(demo)) return demoAttention(el);
    return demoPipeline(el);
  }
  document.addEventListener('DOMContentLoaded', function(){
    // Only render global placeholder demos. Chapter-specific modules use their own scripts.
    document.querySelectorAll('.ml-interactive[data-demo]').forEach(render);
  });
})();
