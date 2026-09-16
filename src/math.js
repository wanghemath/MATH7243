import { Matrix, SingularValueDecomposition } from 'ml-matrix';
export const dot = (a,b) => a.reduce((s,x,i) => s + x*b[i],0);
export const norm = a => Math.sqrt(dot(a,a));
export const sub = (a,b) => a.map((x,i) => x-b[i]);
export const scale = (a,s) => a.map(x=>x*s);

export function projection(y, separation=1) {
  const a=[1,0,1], b=[1-separation,separation,1];
  const X = new Matrix(a.map((x,i)=>[x,b[i]]));
  const svd = new SingularValueDecomposition(X, {autoTranspose:true});
  const theta=svd.solve(Matrix.columnVector(y)).to1DArray();
  const fitted=X.mmul(Matrix.columnVector(theta)).to1DArray();
  const residual=sub(y,fitted);
  return {a,b,theta,fitted,residual,orthogonality:norm(X.transpose().mmul(Matrix.columnVector(residual)).to1DArray()),singular:svd.diagonal,rank:svd.rank,condition:svd.rank<2?Infinity:svd.condition,rss:dot(residual,residual)};
}

export function quadratic(condition=8, rate=.15, steps=20) {
  const c=Math.cos(.55),s=Math.sin(.55);
  const H=new Matrix([[c*c+condition*s*s,c*s*(1-condition)],[c*s*(1-condition),s*s+condition*c*c]]);
  const loss=x=>.5*dot(x,H.mmul(Matrix.columnVector(x)).to1DArray());
  let x=[-2.5,2.2]; const path=[x]; let diverged=false;
  for(let i=0;i<steps;i++){
    const g=H.mmul(Matrix.columnVector(x)).to1DArray();
    const next=x.map((v,j)=>v-rate*g[j]);
    if(norm(next)>30 || !next.every(Number.isFinite)){diverged=true;break;}
    x=next;path.push(x);
  }
  return {H:H.to2DArray(),loss,path,diverged,stable:rate>0&&rate<2/condition,limit:2/condition,finalLoss:loss(x),newton:[path[0],[0,0]]};
}

export function pca(rank=2, zScale=1, standardize=false) {
  const data=Array.from({length:120},(_,i)=>{
    const u=2.8*Math.sin(i*2.399963),v=.9*Math.cos(i*1.719),w=.24*Math.sin(i*4.11);
    return [.83*u-.35*v+.18*w,.45*u+.85*v-.24*w,zScale*(.33*u-.4*v+.84*w)];
  });
  const mean=[0,1,2].map(j=>data.reduce((s,r)=>s+r[j],0)/data.length);
  const centered=data.map(r=>sub(r,mean));
  const sd=[0,1,2].map(j=>Math.sqrt(centered.reduce((s,r)=>s+r[j]**2,0)/(data.length-1)));
  const input=centered.map(r=>r.map((v,j)=>standardize?v/sd[j]:v));
  const svd=new SingularValueDecomposition(new Matrix(input),{autoTranspose:true});
  const axes=svd.rightSingularVectors.to2DArray()[0].map((_,j)=>svd.rightSingularVectors.getColumn(j));
  const values=svd.diagonal.map(s=>s*s/(data.length-1));
  const projected=input.map(r=>[0,1,2].map(j=>axes.slice(0,rank).reduce((s,a)=>s+dot(r,a)*a[j],0)));
  const total=values.reduce((a,b)=>a+b,0), retained=values.slice(0,rank).reduce((a,b)=>a+b,0)/total;
  const error=input.reduce((s,r,i)=>s+norm(sub(r,projected[i]))**2,0);
  return {input,projected,axes,values,retained,error,mean,sd};
}

export function kernel(height=2,lift=1){
  const points=Array.from({length:112},(_,i)=>{
    const outer=i>=56, t=i*2.399963, r=(outer?2:1)+.13*Math.sin(i*1.78);
    return {point:[r*Math.cos(t),r*Math.sin(t),lift*r*r],outer};
  });
  const accuracy=points.filter(({point,outer})=>(point[0]**2+point[1]**2>height)===outer).length/points.length;
  return {points,accuracy,radius:Math.sqrt(height)};
}
