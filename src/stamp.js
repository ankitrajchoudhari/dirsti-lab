// Stamp artwork and CSV export.
export function drawStamp(c,student){
 const num=n=>String(n).padStart(2,'0')
 const g=c.getContext('2d'),green='#153f36',gold='#c29855',cream='#fff8df',red='#a13922'
 g.fillStyle=green;g.fillRect(0,0,1400,1100);g.translate(700,550)
 function line(color,width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 for(let i=0;i<4;i++){g.beginPath();g.rect(-672+i*7,-522+i*7,1344-i*14,1044-i*14);line(gold,i===1?4:1)}
 for(let r of [-1,1])for(let s of [-1,1]){g.save();g.translate(590*r,440*s);for(let j=0;j<24;j++){g.rotate(Math.PI/12);g.beginPath();g.ellipse(23,0,31,8,0,0,7);line(gold,1)}g.restore()}
 function rose(r,k,a,b,col,fill){g.beginPath();for(let j=0;j<=2400;j++){let t=j*Math.PI/1200,d=r+a*Math.cos(k*t+b);g.lineTo(d*Math.cos(t),d*Math.sin(t))}g.closePath();if(fill){g.fillStyle=fill;g.fill()}line(col,1.6)}
 rose(454,40,12,0,gold,cream);for(let j=0;j<22;j++)rose(413,40,31,j*.285,gold);rose(372,0,0,0,green,green);rose(358,0,0,0,gold)
 g.textAlign='center';function text(t,y,font,color=cream,w=650){g.font=font;g.fillStyle=color;g.fillText(t,0,y,w)}
 text('D R I S H T I',-222,'800 48px Man',gold);text('ROBOTICS    /    PRACTICAL LAB',-166,'600 22px Man');text('✦    ✦    ✦    ✦    ✦    ✦',-101,'32px serif',gold)
 g.beginPath();for(let [x,y] of [[-558,-67],[558,-67],[510,4],[558,79],[-558,79],[-510,4]])g.lineTo(x,y);g.closePath();g.fillStyle=red;g.fill();line(gold,4)
 text(student.name,32,'600 76px News,Hind',cream,935);text('ROLL  '+student.no+'     /     06 OF 06',157,'700 32px Man');text(student.date||'',220,'500 37px News',gold);text(student.id||'',270,'25px monospace')
}
export function csvDownload(code,list,lessons){
 const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"'
 const rows=[['Roll','Name','Passed (of 6)','Experiments passed','Wrong tries','Stamp ID','Stamp date'],...list.map(p=>[p.no,p.name,p.done.length,p.done.map(i=>lessons[i][1]).join('; '),p.tries,p.id||'',p.date||''])]
 const blob=new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'}),a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='DRISHTI-class-'+code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}

