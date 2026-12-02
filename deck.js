/* TL Danielle Weekly Report — deck renderer. Reads window.REPORT_DATA. */
(function(){
"use strict";
var R = window.REPORT_DATA || { weeks:{}, weekOrder:[] };
var weeks = R.weeks, order = R.weekOrder || [];
// pick the latest week that has *meaningful* call volume (not a stub with
// 1–2 out-of-hours calls and 0 answered), so slides don't show "No data".
var sel = (function(){
  // 1) latest week with meaningful call volume AND team data (scorecards OR
  //    email/call productivity), so slides 7/8/9 render the current week too.
  for(var i=order.length-1;i>=0;i--){ var w=weeks[order[i]]; if(w && w.call && w.call.combined && (w.call.combined.answered>0 || w.call.combined.total>=5) && w.team && ((w.team.rank && w.team.rank.length>0) || (w.team.emailProductivity && w.team.emailProductivity.length>0) || (w.team.callStats && w.team.callStats.length>0))) return order[i]; }
  // 2) latest week with meaningful call volume AND team/scorecard data.
  for(var i=order.length-1;i>=0;i--){ var w=weeks[order[i]]; if(w && w.call && w.call.combined && (w.call.combined.answered>0 || w.call.combined.total>=5) && w.team && w.team.rank && w.team.rank.length>0) return order[i]; }
  // 3) fallback: latest week with meaningful call volume.
  for(var i=order.length-1;i>=0;i--){ var w=weeks[order[i]]; if(w && w.call && w.call.combined && (w.call.combined.answered>0 || w.call.combined.total>=5)) return order[i]; }
  // 4) fallback: latest week with any call data.
  for(var i=order.length-1;i>=0;i--){ var w=weeks[order[i]]; if(w && w.call && w.call.combined && w.call.combined.total>0) return order[i]; }
  return order.length?order[order.length-1]:null;
})();
var si = 0;

function cur(){ return weeks[sel] || null; }
function prevWeek(){ return weeks[sel] && weeks[sel].prev ? weeks[weeks[sel].prev] : null; }

/* ---------- week-over-week change note (pop-out) ---------- */
function wkPct(d, base){ if(base==null||base===0) return d==null?'':( '('+num(Math.abs(d))+')' ); return '('+ (d>=0?'+':'')+ (d/base*100).toFixed(0) +'%)'; }
function wkDelta(cur, prev, fmt){
  if(cur==null&&prev==null) return '';
  if(prev==null) return '<b>'+fmt(cur)+'</b>';
  var d = (cur||0)-(prev||0);
  return '<b>'+fmt(cur)+'</b> <span class="wkd '+(d>0?'up':(d<0?'down':'flat'))+'">'+(d>0?'▲':'')+(d<0?'▼':'')+' '+fmt(Math.abs(d))+' '+wkPct(d, prev)+'</span>';
}
function weekNote(w){
  var c = w.call && w.call.combined;
  var pwk = w.prev && weeks[w.prev] ? weeks[w.prev] : null;
  var pc = pwk && pwk.call ? pwk.call.combined : null;
  if(!c) return '';
  var parts = [];
  if(c.total!=null && pc && pc.total!=null){
    parts.push('Answered '+wkDelta(c.answered, pc.answered, num)+' of '+num(c.total)+' calls');
  } else if(c.answered!=null){
    parts.push('Answered '+num(c.answered)+' calls this week');
  }
  var bd = w.call && w.call.breakdown;
  var pbd = pwk && pwk.call ? pwk.call.breakdown : null;
  var tix = bd?bd.totalTickets:null, ptix = pbd?pbd.totalTickets:null;
  if(tix!=null){
    parts.push((ptix!=null?'Tickets '+wkDelta(tix,ptix,num):'Tickets '+num(tix)));
  }
  var rf = bd?bd.refundAmount:null, prf = pbd?pbd.refundAmount:null;
  if(rf!=null){
    parts.push((prf!=null?'Refunds '+wkDelta(rf,prf,money):'Refunds '+money(rf)));
  }
  var top = (bd&&bd.topDriversBySub&&bd.topDriversBySub[0]);
  if(top){
    parts.push('Top driver: <b>'+esc(top.k)+'</b> ('+num(top.count)+')');
  }
  return '<div class="wknote"><span class="wknote-ic">&#128172;</span><div>'+parts.join(' &middot; ')+'</div></div>';
}


/* ---------- formatters ---------- */
function num(x){ return (x==null?0:x).toLocaleString(); }
function money(x){ x=x||0; return (x<0?'-':'') + '$' + Math.abs(x).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}); }
function moneyS(x){ x=x||0; return (x>=0?'+':'-') + '$' + Math.abs(x).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}); }
function pctS(x){ x=x||0; return (x>=0?'+':'-') + Math.abs(x).toFixed(1) + '%'; }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function delta(cur, prevVal, opts){
  opts = opts||{};
  var d = (cur==null?0:cur) - (prevVal==null?0:prevVal);
  var cls = d===0 ? 'flat' : ((d>0) ? (opts.invert?'down':'up') : (opts.invert?'up':'down'));
  var arrow = d>0 ? '▲' : (d<0 ? '▼' : '•');
  var f = opts.fmt ? opts.fmt(d) : moneyS(d);
  return '<span class="delta '+cls+'">'+arrow+' '+f+'</span>';
}

function kpi(lbl, val, sub, cls){
  return '<div class="kpi '+(cls||'')+'"><div class="lbl">'+esc(lbl)+'</div>'+
         '<div class="val">'+val+'</div>'+(sub?'<div class="sub">'+sub+'</div>':'')+'</div>';
}

function value(v,fmt){ return fmt?fmt(v):num(v); }
function ahtToSec(s){ if(!s) return null; var p=s.split(':'); if(p.length===1){ var n=parseInt(s,10); return isNaN(n)?null:n; } return (+p[0])*3600+(+p[1]||0)*60+(+p[2]||0); }
function secToAht(sec){ sec=Math.round(sec||0); var h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=sec%60; return (h?h+':':'')+(m<10&&h?'0':'')+m+':'+(s<10?'0':'')+s; }

function bars(rows, color, valFmt, valClass, clickable){
  if(!rows || !rows.length) return '<div class="small" style="padding:10px">No data for this week.</div>';
  var max = Math.max.apply(null, rows.map(function(r){ return r.v||0; }));
  var out = '<div class="bars">';
  rows.forEach(function(r){
    var w = max>0 ? Math.max(4, (r.v/max)*100) : 0;
    var vs = r.vs||'';
    var lblCls = clickable ? ' class="bar-lbl lb-clickable" data-agent="'+esc(r.l)+'"' : ' class="bar-lbl"';
    out += '<div class="bar-row"><div'+lblCls+' title="'+esc(r.l)+'">'+esc(r.l)+'</div>'+
      '<div class="bar-track"><div class="bar-fill" style="width:'+w+'%;background:'+color+'"></div></div>'+
      '<div class="bar-val'+(valClass?' '+valClass:'')+'">'+value(r.v,valFmt)+' <span class="small">'+vs+'</span></div></div>';
  });
  return out + '</div>';
}

function vBars(rows, color, valFmt){
  if(!rows || !rows.length) return '<div class="small" style="padding:10px">No data for this week.</div>';
  var max = Math.max.apply(null, rows.map(function(r){ return r.v||0; }));
  var out = '<div class="vbars">';
  rows.forEach(function(r){
    var h = max>0 ? Math.max(6, (r.v/max)*100) : 0;
    out += '<div class="vbar"><div class="vbar-val">'+value(r.v,valFmt)+'</div>'+
      '<div class="vbar-track"><div class="vbar-fill" style="height:'+h+'%;background:'+color+'"></div></div>'+
      '<div class="vbar-lbl" title="'+esc(r.l)+'">'+esc(r.l)+'</div></div>';
  });
  return out + '</div>';
}

function comboChart(rows, color, valFmt){
  if(!rows || !rows.length) return '<div class="small" style="padding:10px">No data for this week.</div>';
  var max = Math.max.apply(null, rows.map(function(r){ return r.v||0; }));
  var n = rows.length, stepW = 100/n, i;
  var deltas='', vals='', tracks='', weeks='', pts=[];
  for(i=0;i<n;i++){
    var r=rows[i], h = max>0 ? Math.max(3,(r.v/max)*100) : 0;
    var cx = (i*stepW)+(stepW/2);
    var topY = 100-h;
    pts.push(cx.toFixed(2)+','+topY.toFixed(2));
    var d='';
    if(i>0){
      var pv=rows[i-1].v||0, cv=r.v||0, dd=cv-pv, cl=dd>0?'up':(dd<0?'down':'flat');
      d = dd!==0 ? '<div class="cd '+cl+'">'+(dd>0?'&#9650;':'&#9660;')+' '+value(Math.abs(dd),valFmt)+'</div>' : '<div class="cd flat">&bull;</div>';
    } else d='<div class="cd"></div>';
    deltas += d;
    vals += '<div class="cv">'+value(r.v,valFmt)+'</div>';
    tracks += '<div class="ct"><div class="ct-track"><div class="ct-bar" style="height:'+h+'%;background:'+color+'"></div></div></div>';
    weeks += '<div class="cw" title="'+esc(r.l)+'">'+esc(r.l)+'</div>';
  }
  var line='<polyline points="'+pts.join(' ')+'" fill="none" stroke="#3A2A33" stroke-width="2.5" stroke-linejoin="round"/>';
  var dots=pts.map(function(p){ var xy=p.split(','); return '<circle cx="'+xy[0]+'" cy="'+xy[1]+'" r="1.6" fill="#3A2A33"/>'; }).join('');
  return '<div class="combo">'+
    '<div class="combo-row">'+deltas+'</div>'+
    '<div class="combo-row">'+vals+'</div>'+
    '<div class="combo-plot">'+tracks+'<svg class="combo-line" viewBox="0 0 100 100" preserveAspectRatio="none">'+line+dots+'</svg></div>'+
    '<div class="combo-row">'+weeks+'</div>'+
    '</div>';
}function stackedBars(rows, colorA, colorB, channel){
  if(!rows || !rows.length) return '<div class="small" style="padding:10px">No data.</div>';
  var max = Math.max.apply(null, rows.map(function(r){ return (r.a||0)+(r.b||0); }));
  var out = '<div class="bars">';
  rows.forEach(function(r){
    var tot=(r.a||0)+(r.b||0);
    var wa=max>0?(r.a||0)/max*100:0, wb=max>0?(r.b||0)/max*100:0;
    var lblCls = channel ? ' class="bar-lbl lb-clickable" data-ivr="'+esc(r.l)+'" data-channel="'+esc(channel)+'"' : ' class="bar-lbl"';
    out += '<div class="bar-row"><div'+lblCls+' title="'+esc(r.l)+'">'+esc(r.l)+'</div>'+
      '<div class="bar-track" style="display:flex">'+
        '<div class="bar-fill" style="width:'+wa+'%;background:'+colorA+';border-radius:8px 0 0 8px">'+(r.a>0?'<span class="seg-count">'+num(r.a)+'</span>':'')+'</div>'+
        '<div class="bar-fill" style="width:'+wb+'%;background:'+colorB+';border-radius:0 8px 8px 0">'+(r.b>0?'<span class="seg-count">'+num(r.b)+'</span>':'')+'</div>'+
      '</div><div class="bar-val"><b>'+num(tot)+'</b></div></div>';
  });
  return out + '</div>';
}

function donut(parts, colors){
  if(!parts || !parts.length) return '<div class="small" style="padding:10px">No data.</div>';
  var total = parts.reduce(function(a,b){return a+(b.v||0);},0);
  var R=42, C=2*Math.PI*R, acc=0;
  var segs = parts.map(function(p,i){
    var frac = total>0 ? (p.v||0)/total : 0;
    var dash=frac*C, gap=C-dash, off=-acc*C; acc+=frac;
    return '<circle r="'+R+'" cx="50" cy="50" fill="none" stroke="'+(colors[i%colors.length])+'" stroke-width="16" stroke-dasharray="'+dash+' '+gap+'" stroke-dashoffset="'+off+'"/>';
  }).join('');
  var legend = parts.map(function(p,i){
    var pc = total>0 ? ((p.v||0)/total*100).toFixed(0) : 0;
    return '<div class="li"><span class="sw" style="background:'+(colors[i%colors.length])+'"></span><span class="nm">'+esc(p.l)+'</span><span class="pc">'+pc+'%</span></div>';
  }).join('');
  return '<div class="donut-wrap"><div class="donut"><svg viewBox="0 0 100 100">'+segs+'</svg><div class="center"><div class="v">'+num(total)+'</div><div class="l">calls</div></div></div><div class="legend">'+legend+'</div></div>';
}

function sales_series(n){
  var arr = [];
  var startIdx = order.indexOf(sel); if(startIdx<0) startIdx=order.length-1;
  for(var i=startIdx;i>=0 && arr.length<n;i--){
    var wk=weeks[order[i]];
    arr.push({l:wk.label, v:wk.sales.total||0});   // latest first (top of chart)
  }
  return arr;
}
function refund_series_by_channel(n, ch){
  var arr = [];
  var startIdx = order.indexOf(sel); if(startIdx<0) startIdx=order.length-1;
  for(var i=startIdx;i>=0 && arr.length<n;i--){
    var wk = weeks[order[i]];
    var bd = wk.call && wk.call.breakdown ? wk.call.breakdown : null;
    var ref = bd && bd[ch] ? (bd[ch].refundAmount||0) : 0;
    arr.unshift({l:wk.label, v:ref});
  }
  return arr;
}
function refund_series(n){
  var arr = [];
  var startIdx = order.indexOf(sel); if(startIdx<0) startIdx=order.length-1;
  for(var i=startIdx;i>=0 && arr.length<n;i--){
    var wk = weeks[order[i]];
    var ref = wk.call && wk.call.breakdown ? wk.call.breakdown.refundAmount : 0;
    arr.unshift({l:wk.label, v:ref||0});           // oldest first (left of chart)
  }
  return arr;
}
function weeklyTopSellers(n){
  var arr = [];
  var startIdx = order.indexOf(sel); if(startIdx<0) startIdx=order.length-1;
  for(var i=startIdx;i>=0 && arr.length<n;i--){
    var wk = weeks[order[i]];
    var agents = (wk.sales && wk.sales.byAgent) || [];
    var top = agents.reduce(function(a,b){ return (b.amt>a.amt)?b:a; }, {a:'—', amt:0});
    arr.push({week: wk.label, seller: top.a, amt: top.amt});
  }
  return arr;
}

function slide(num, title, sub, bodyHtml, note){
  var wb = sel ? '<span class="weekbadge">'+esc(weeks[sel].label)+'</span>' : '';
  return '<section class="slide"><div class="shead">'+
    '<div class="snum">'+num+'</div><div><div class="stitle">'+esc(title)+'</div>'+
    '<div class="ssub">'+esc(sub||'')+'</div></div>'+wb+'</div>'+
    '<div class="sbody">'+bodyHtml+'</div>'+
    (note?'<div class="snote">'+note+'</div>':'')+
    '<div class="foot"><div class="small">Danielle Ann Mari Crizaldo Weekly report</div>'+
    '<div class="nvg"><span class="dots" id="dots"></span></div></div></section>';
}

/* ---------- interactive lightbox ---------- */
function openLightbox(title, sub, html){
  var ov = document.getElementById('lbOverlay');
  if(!ov){
    ov = document.createElement('div');
    ov.id = 'lbOverlay';
    ov.className = 'lb-overlay';
    ov.innerHTML = '<div class="lb-box"><div class="lb-head"><div><h2></h2><div class="lb-sub"></div></div><button class="lb-close" title="Close">&#10005;</button></div><div class="lb-body"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function(e){ if(e.target===ov) closeLightbox(); });
    ov.querySelector('.lb-close').addEventListener('click', closeLightbox);
    document.addEventListener('keydown', function(e){ if(e.key==='Escape') closeLightbox(); });
  }
  ov.querySelector('.lb-head h2').textContent = title;
  ov.querySelector('.lb-sub').textContent = sub || '';
  ov.querySelector('.lb-body').innerHTML = html;
  ov.classList.add('open');
}
function closeLightbox(){
  var ov = document.getElementById('lbOverlay');
  if(ov) ov.classList.remove('open');
}
window.__openLightbox = openLightbox;
window.__closeLightbox = closeLightbox;


/* ---------- lightbox content builders ---------- */
function fmtDayShort(iso){
  var d = new Date(iso + 'T00:00:00');
  var days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  return days[d.getDay()] + ' ' + (d.getMonth()+1) + '/' + d.getDate();
}
function fmtDateLong(iso){
  var d = new Date(iso + 'T00:00:00');
  var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}
function fmtHour(h){
  // 12-hour format (not 24h)
  var hh = h % 12; if(hh===0) hh=12;
  var ampm = h < 12 ? 'AM' : 'PM';
  return hh + ':00 ' + ampm;
}
function fmtMin(min){
  // format minutes as H:MM:SS
  var total = Math.round(min*60); // seconds
  var h = Math.floor(total/3600), m = Math.floor((total%3600)/60), s = total%60;
  return h + ':' + (m<10?'0':'') + m + ':' + (s<10?'0':'') + s;
}
function eventTable(events, color){
  if(!events || !events.length) return '<div class="lb-empty">No records.</div>';
  var totalMin = events.reduce(function(a,e){return a+e.min;},0);
  var th = '<tr><th>DATE</th><th>HOUR</th><th>DURATION</th></tr>';
  var tb = events.map(function(e){
    return '<tr><td>'+fmtDateLong(e.date)+'</td><td>'+fmtHour(e.hour)+'</td><td>'+fmtMin(e.min)+'</td></tr>';
  }).join('');
  tb += '<tr class="lb-total"><td colspan="2">Total</td><td>'+fmtMin(totalMin)+' ('+totalMin.toFixed(2)+' min)</td></tr>';
  return '<table><thead>'+th+'</thead><tbody>'+tb+'</tbody></table>';
}
function agentDailyLightbox(agent){
  var c = cur().call || {};
  var boE = (c.backOfficeEvents||{})[agent] || [];
  var dndE = (c.dndEvents||{})[agent] || [];
  if(!boE.length && !dndE.length) return '<div class="lb-empty">No back-office or DND records for '+esc(agent)+' this week.</div>';
  var boTot = boE.reduce(function(a,e){return a+e.min;},0);
  var dnTot = dndE.reduce(function(a,e){return a+e.min;},0);
  var out = '<div class="lb-sec-title"><span class="sw" style="background:#B99BDD"></span>Back-Office — '+boE.length+' events · total '+fmtMin(boTot)+'</div>'+
    eventTable(boE, '#B99BDD')+
    '<div class="lb-sec-title"><span class="sw" style="background:#4E9BE5"></span>DND — '+dndE.length+' events · total '+fmtMin(dnTot)+'</div>'+
    eventTable(dndE, '#4E9BE5');
  return out;
}
function ivrBranchLightbox(ch, branch){
  var ih = (cur().call.ivrHourly||{})[ch] || {branches:{}};
  var b = (ih.branches||{})[branch];
  if(!b || !b.days.length) return '<div class="lb-empty">No hourly IVR data for '+esc(branch)+' this week.</div>';
  var days = b.days, hours = b.hours;
  var seated = (cur().call.seated) || {};
  var th = '<tr><th>Hour</th>'+days.map(function(d){ return '<th>'+fmtDayShort(d)+'</th>'; }).join('')+'<th>Total</th></tr>';
  var tb = hours.map(function(h){
    var cells = days.map(function(d){
      var cell = (b.data[d]||{})[h] || {answered:0,abandoned:0,missed:0};
      var tot = (cell.answered||0)+(cell.missed||0)+(cell.abandoned||0);
      return '<td>'+(tot||'—')+'</td>';
    });
    var rowTot = days.reduce(function(x,d){ var c=(b.data[d]||{})[h]||{}; return x+(c.answered||0)+(c.missed||0)+(c.abandoned||0); },0);
    return '<tr><td>'+fmtHour(parseInt(h,10))+'</td>'+cells.join('')+'<td class="lb-total">'+(rowTot||'—')+'</td></tr>';
  }).join('');
  var dayTot = days.map(function(d){
    var t = hours.reduce(function(x,h){ var c=(b.data[d]||{})[h]||{}; return x+(c.answered||0)+(c.missed||0)+(c.abandoned||0); },0);
    return '<td class="lb-total">'+(t||'—')+'</td>';
  }).join('');
  var grand = days.reduce(function(x,d){ return x + hours.reduce(function(x2,h){ var c=(b.data[d]||{})[h]||{}; return x2+(c.answered||0)+(c.missed||0)+(c.abandoned||0); },0); },0);
  tb += '<tr class="lb-total"><td>Total</td>'+dayTot+'<td>'+grand+'</td></tr>';
  return '<div class="small" style="margin-bottom:10px">Total calls received per hour under this IVR branch.</div>'+
    '<table><thead>'+th+'</thead><tbody>'+tb+'</tbody></table>';
}


/* ================= SLIDE 1 — Weekly Sales & Business Overview ================= */
function s1(){
  var c = cur(), p = prevWeek(), s = c.sales;
  var sPrev = p ? (p.sales.total||0) : null;
  var dCh = s.byChannel || {};
  var kw = dCh;
  var chanPills = Object.keys(dCh).map(function(ch){
    var o = dCh[ch];
    var pillCls = /inbound/i.test(ch) ? 'pink' : 'blue';
    return '<span class="pill '+pillCls+'"><span class="sw" style="background:'+(pillCls==='pink'?'#E8578E':'#4E9BE5')+'"></span>'+
      esc(ch)+' &nbsp;<b>'+money(o.amt)+'</b> &middot; '+num(o.orders)+' orders</span>';
  }).join('') || '<span class="small">No channel data</span>';
  var topBrand = (s.byBrand||[]).slice(0,3).map(function(b){ return {l:b.b, v:b.amt}; });
  var curWk = weeks[sel];
  var prevWk = weeks[sel] && weeks[sel].prev ? weeks[weeks[sel].prev] : null;
  function top3(wk){ return ((wk && wk.sales && wk.sales.byAgent)||[]).slice(0,3).map(function(a){ return {seller:a.a, amt:a.amt}; }); }
  var curTop = top3(curWk);
  var prevTop = prevWk ? top3(prevWk) : [];
  var tr = sales_series(5);
  var hero =
    '<div class="hero"><div class="lbl">Weekly Sales</div>'+
    '<div class="herorow"><div class="heroL">'+
      '<div class="bigv">'+money(s.total)+' <small>/ '+num(s.orders)+' orders</small></div>'+
      '<div class="sub" style="margin-top:6px">Avg order '+money(s.avg)+
               (sPrev!=null ? ' &middot; Prev week '+money(sPrev)+' '+delta(s.total, sPrev, {fmt:function(d){return moneyS(d)+' ('+pctS(sPrev?d/sPrev*100:0)+')';}, invert:false}) : '<span class="small">first week</span>')+
            '</div></div>'
      '<div class="heroR">'+chanPills+'</div></div></div>';
  var krow = '<div class="kpis">'+
    kpi('Orders', num(s.orders), 'avg '+money(s.avg||0))+
    kpi('Inbound', money(kw.Inbound?kw.Inbound.amt:0), (kw.Inbound?num(kw.Inbound.orders)+' orders':''), 'tot')+
    kpi('SMS Callback', money(kw['SMS CB']?kw['SMS CB'].amt:0), (kw['SMS CB']?num(kw['SMS CB'].orders)+' orders':''), 'blue')+'</div>';
  var sec =
    '<div class="hero">'+hero+'</div>'+krow+
    '<div class="cols"><div class="col"><h3>📈 Weekly Sales Trend (last '+tr.length+' weeks)</h3>'+bars(tr,'#E8578E',money)+
      '<h3 style="margin-top:10px">💼 Sales by Channel</h3>'+
      '<div class="scrollbox"><table><thead><tr><th>Channel</th><th>Sales</th><th>Orders</th><th>Avg</th></tr></thead><tbody>'+
      Object.keys(dCh).map(function(ch){
        var o=dCh[ch]; var avg=o.orders?o.amt/o.orders:0;
        return '<tr><td>'+esc(ch)+'</td><td>'+money(o.amt)+'</td><td>'+num(o.orders)+'</td><td>'+money(avg)+'</td></tr>';
      }).join('')+'</tbody></table></div></div>'+
    '<div class="col"><h3>★ Top Selling Products</h3>'+bars(topBrand,'#E8578E',money)+
      '<h3 style="margin-top:10px">🏆 Weekly Top Sellers</h3>'+
      '<div class="scrollbox"><table><thead><tr><th>Week</th><th>#1</th><th>#2</th><th>#3</th></tr></thead><tbody>'+
      '<tr><td>'+esc(curWk.label)+'</td>'+curTop.map(function(s){ return '<td>'+esc(s.seller)+'<br><span class="small">'+money(s.amt)+'</span></td>'; }).join('')+'</tr>'+
      (prevWk ? '<tr><td>'+esc(prevWk.label)+'</td>'+prevTop.map(function(s){ return '<td>'+esc(s.seller)+'<br><span class="small">'+money(s.amt)+'</span></td>'; }).join('')+'</tr>' : '')+
      '</tbody></table></div></div></div>';
  return slide(1, 'Weekly Sales & Business Overview',
    'How did we perform this week?'+(sPrev!=null?'  ·  Compared to '+weeks[weeks[sel].prev].label+' ('+money(sPrev)+')':''), sec);
}

/* ================= SLIDE 2 — IVR Branch Performance (2-week) ================= */
function s2(){
  function ivrBlock(ch, w){
    var cv = w.call[ch]||{};
    var top = (cv.ivr||[]).slice(0,5);
    var stacked = top.map(function(x){ return {l:x.branch, a:x.answered, b:x.abandoned}; });
    var share = top.map(function(x){ return {l:x.branch, v:x.total}; });
    return '<div class="col"><h3>'+esc(ch)+' IVR — Top 5 <span class="small">(click branch for hourly)</span></h3>'+
      '<div class="legend-inline"><span class="li"><span class="sw" style="background:#E8578E"></span>Ans '+num(stacked.reduce(function(a,x){return a+x.a;},0))+'</span><span class="li"><span class="sw" style="background:#B99BDD"></span>Aband '+num(stacked.reduce(function(a,x){return a+x.b;},0))+'</span></div>'+
      stackedBars(stacked,'#E8578E','#B99BDD',ch)+
      '<div class="small" style="flex:none">Branch Share</div>'+donut(share,['#E8578E','#B99BDD','#4E9BE5','#7FCBA6','#F0A579'])+'</div>';
  }
  function weekBlock(w){
    var curCls = (w===weeks[sel]) ? ' wk-cur' : '';
    return '<div class="wkblock'+curCls+'"><div class="wklabel"><span class="wkdot '+(w===weeks[cur().prev]?'wkprev':'wkcur')+'"></span>'+
      '<b>'+esc(w.label)+'</b></div><div class="cols ivr">'+ivrBlock('OHA',w)+ivrBlock('NON-OHA',w)+'</div></div>';
  }
  var curW = cur(), prevW = prevWeek();
  var body = '<div class="two-week-scroll">'+weekBlock(curW)+(prevW?weekBlock(prevW):'')+'</div>';
  return slide(2,'IVR Branch Performance — 2-Week Overview','Answered vs abandoned by IVR branch (current left, previous right)',
    '<div style="display:flex;flex-direction:column;gap:10px;min-height:0;flex:1">'+body+'</div>');
}

/* ================= SLIDE 3 — Call Breakdown (2-week) ================= */
function s3(){
  function drvBlock(w){
    var bd = w.call.breakdown||{};
    var oha = bd.oha||{}, nonoha = bd.nonoha||{};
    var topDrivers = (bd.topDriversBySub||[]).slice(0,5).map(function(x){ return {l:x.k, v:x.count}; });
    var krow = '<div class="kpis">'+
      kpi('Total', num(bd.totalTickets||0),'tickets')+
      kpi('OHA', num(oha.tickets||0),'')+
      kpi('Non-OHA', num(nonoha.tickets||0),'')+
      kpi('Refund Tickets', num(bd.refundTickets||0),'')+'</div>';
    var curCls = (w===weeks[sel]) ? ' wk-cur' : '';
    return '<div class="wkblock'+curCls+'"><div class="wklabel"><span class="wkdot '+(w===weeks[cur().prev]?'wkprev':'wkcur')+'"></span><b>'+esc(w.label)+'</b></div>'+
      krow+'<h4>Top 5 Call Drivers <span class="small">(all branches · by subcategory)</span></h4>'+
      '<div class="col" style="flex:1">'+bars(topDrivers,'#E8578E',num)+'</div></div>';
  }
  var curW = cur(), prevW = prevWeek();
  // interactive per-call-driver drill-down (current week only)
  var bd = curW.call.breakdown||{};
  var perCat = bd.perCatDrivers||{};
  var cats = Object.keys(perCat).sort();
  var dd = '<div class="dd-wrap"><label>Per-Branch Top Call Drivers (current week)</label>'+
    '<select id="catDrvSel"><option value="">— pick a call driver —</option>'+cats.map(function(cat){
      return '<option value="'+esc(cat)+'">'+esc(cat.replace(/_/g,' '))+'</option>';
    }).join('')+'</select></div>';
  var panel = '<div class="cat-panel" id="catDrvPanel"><div class="small" style="padding:12px">Select a call driver to see its top subcategories.</div></div>';
  var body = '<div class="two-week-scroll">'+drvBlock(curW)+(prevW?drvBlock(prevW):'')+'</div>'+
    '<div class="wkblock" style="flex:none"><div class="wklabel"><span class="wkdot wkcur"></span><b>📂 Per-Branch Top Call Drivers</b></div>'+dd+panel+'</div>';
  return slide(3,'Call Breakdown — 2-Week Overview','Top call drivers side-by-side (current left, previous right)',
    '<div style="display:flex;flex-direction:column;gap:12px;min-height:0;flex:1">'+body+'</div>');
}
function __renderCatDrivers(cat){
  var panel = document.getElementById('catDrvPanel');
  if(!panel) return;
  var bd = (cur().call.breakdown||{});
  var perCat = bd.perCatDrivers||{};
  if(cat && perCat[cat]){
    var rows = perCat[cat].map(function(x,i){
      return '<tr><td>'+(i+1)+'</td><td>'+esc(x.k)+'</td><td>'+num(x.count)+'</td></tr>';
    }).join('');
    var total = perCat[cat].reduce(function(a,x){return a+x.count;},0);
    panel.innerHTML = '<table><thead><tr><th>#</th><th>Subcategory</th><th>Tickets</th></tr></thead><tbody>'+
      rows+'<tr class="lb-total"><td colspan="2">Total</td><td>'+num(total)+'</td></tr></tbody></table>'+
      '<div class="small" style="margin-top:6px">'+esc(cat.replace(/_/g,' '))+' — top subcategories by ticket volume.</div>';
  } else {
    panel.innerHTML = '<div class="small" style="padding:12px">Select a call driver to see its top subcategories.</div>';
  }
}
window.__renderCatDrivers = __renderCatDrivers;

/* ================= SLIDE 4 — Refund Overview (2-week) ================= */
function s4(){
  function refBlock(w){
    var bd = w.call.breakdown||{};
    var oha = bd.oha||{}, nonoha = bd.nonoha||{};
    function sortRefund(rows){ return (rows||[]).slice().sort(function(a,b){ return (b.refund||0)-(a.refund||0); }); }
    var ohaReasons = sortRefund(oha.topRefundReason).slice(0,3).map(function(x){ return {l:x.k, v:x.refund, vs:num(x.count)+' '+(x.count===1?'ticket':'tickets')}; });
    var nonohaReasons = sortRefund(nonoha.topRefundReason).slice(0,3).map(function(x){ return {l:x.k, v:x.refund, vs:num(x.count)+' '+(x.count===1?'ticket':'tickets')}; });
    var krow = '<div class="kpis">'+
      kpi('OHA Refunded', money(oha.refundAmount||0),'','tot')+
      kpi('Non-OHA Refunded', money(nonoha.refundAmount||0),'','blue')+
      kpi('Total Refund', money(bd.refundAmount||0),'')+
      kpi('Refund Tickets', num(bd.refundTickets||0),'')+'</div>';
    var curCls = (w===weeks[sel]) ? ' wk-cur' : '';
    return '<div class="wkblock'+curCls+'"><div class="wklabel"><span class="wkdot '+(w===weeks[cur().prev]?'wkprev':'wkcur')+'"></span><b>'+esc(w.label)+'</b></div>'+
      krow+'<div class="cols">'+
      '<div class="col"><h4><span class="dot" style="background:#E8578E"></span>OHA Top Refund Reasons</h4>'+bars(ohaReasons,'#E8578E',money,'hl')+'</div>'+
      '<div class="col"><h4><span class="dot" style="background:#4E9BE5"></span>Non-OHA Top Refund Reasons</h4>'+bars(nonohaReasons,'#4E9BE5',money,'hl')+'</div></div>'+
      '<div class="col" style="flex:1"><h4>🏷 Top Refund Reason per Brand</h4>'+
      '<div class="scrollbox"><table><thead><tr><th>Brand</th><th class="td-money">Refunded</th><th class="td-tix">Tickets</th></tr></thead><tbody>'+
      (bd.byBrand||[]).slice(0,6).map(function(x){ return '<tr><td>'+esc(x.brand)+'</td><td class="td-money">'+money(x.refund)+'</td><td class="td-tix">'+num(x.tickets)+'</td></tr>'; }).join('')+
      '</tbody></table></div></div></div>';
  }
  var curW = cur(), prevW = prevWeek();
  function refDiffChip(){
    if(!curW || !prevW) return '';
    var cb = curW.call.breakdown||{}, pb = prevW.call.breakdown||{};
    var ca = cb.refundAmount||0, pa = pb.refundAmount||0;
    var ct = cb.refundTickets||0, pt = pb.refundTickets||0;
    var dA = ca-pa, dT = ct-pt;
    var aCls = dA>0?'up':(dA<0?'down':'flat');
    var tCls = dT>0?'up':(dT<0?'down':'flat');
    return '<div class="chiprow">'+
      '<span class="pill"><span class="mini-lbl">Total vs prev</span> <span class="ind '+aCls+'">'+(dA>0?'▲':'')+(dA<0?'▼':'')+' '+moneyS(dA)+' <span class="small">('+(pa?pctS(dA/pa*100):'—')+')</span></span></span>'+
      '<span class="pill"><span class="mini-lbl">Tickets vs prev</span> <span class="ind '+tCls+'">'+(dT>0?'▲':'')+(dT<0?'▼':'')+' '+num(Math.abs(dT))+' <span class="small">('+(pt?pctS(dT/pt*100):'—')+')</span></span></span>'+
      '</div>';
  }
  var body = '<div style="display:flex;flex-direction:column;gap:10px;min-height:0;flex:1">'+
    refDiffChip()+'<div class="two-week-scroll">'+refBlock(curW)+(prevW?refBlock(prevW):'')+'</div></div>';
  return slide(4,'Refund Overview — 2-Week Overview','Refund tickets, amounts & top reasons per channel (current left, previous right)',
    body);
}

/* ================= SLIDE 5 — Week-over-Week Refund Trends ================= */
function s5(){
  var c = cur(), p = prevWeek();
  var bd = c.call.breakdown||{}, pbd = p && p.call.breakdown ? p.call.breakdown : null;
  var trAll = refund_series(4);
  var trOha = refund_series_by_channel(4,'oha');
  var trNon = refund_series_by_channel(4,'nonoha');
  var curAmt = bd.refundAmount||0, prevAmt = pbd ? pbd.refundAmount : null;
  var rows = '<div class="kpis">'+
    kpi('Refund $ — now', money(curAmt), prevAmt!=null? 'vs '+money(prevAmt):'','accent')+
    kpi('Refund Tickets', num(bd.refundTickets||0), pbd?'vs '+num(pbd.refundTickets||0):'')+
    kpi('WoW Change', prevAmt!=null? moneyS(curAmt-prevAmt):'—', prevAmt? pctS((curAmt-prevAmt)/prevAmt*100):'')+'</div>';
  var body = rows +
    '<div class="cols">'+
      '<div class="col"><h3><span class="dot" style="background:#E8578E"></span>OHA Refund Trend</h3>'+comboChart(trOha,'#E8578E',money)+'</div>'+
      '<div class="col"><h3><span class="dot" style="background:#4E9BE5"></span>Non-OHA Refund Trend</h3>'+comboChart(trNon,'#4E9BE5',money)+'</div>'+
    '</div>'+
    '<div class="col" style="flex:1"><h3>📈 All Channels Refund Trend</h3>'+comboChart(trAll,'#D9455F',money)+'</div>';
  return slide(5,'Week-over-Week Refund Trends','Refunded amount across recent weeks', body);
}

/* ================= SLIDE 6 — Back Office Hours (2-week) ================= */
function s6(){
  function boBlock(w){
    var bo = (w.call && w.call.backOffice) || [];
    var dnd = (w.call && w.call.dnd) || [];
    var total = bo.reduce(function(a,b){return a+b.hrs;},0);
    var dndTotal = dnd.reduce(function(a,b){return a+b.hrs;},0);
    var rows = bo.map(function(b){ return {l:b.a, v:b.hrs}; });
    var dndRows = dnd.map(function(b){ return {l:b.a, v:b.hrs}; });
    var krow = '<div class="kpis">'+
      kpi('Agents (back office)', num(bo.length),'')+
      kpi('Total BO Hours', num(Math.round(total*10)/10)+' h','','accent')+
      kpi('DND Agents', num(dnd.length),'','blue')+
      kpi('Total DND Hours', num(Math.round(dndTotal*10)/10)+' h','','blue')+'</div>';
    var curCls = (w===weeks[sel]) ? ' wk-cur' : '';
    return '<div class="wkblock'+curCls+'"><div class="wklabel"><span class="wkdot '+(w===weeks[cur().prev]?'wkprev':'wkcur')+'"></span><b>'+esc(w.label)+'</b></div>'+
      krow+
      '<div class="cols">'+
      '<div class="col"><h4><span class="dot" style="background:#B99BDD"></span>Back-Office Hours <span class="small">(click name)</span></h4>'+
        (rows.length?'':'<div class="small">No back-office activity.</div>')+
        '<div style="flex:1">'+bars(rows,'#B99BDD',function(v){return v+' h';},null,true)+'</div></div>'+
      '<div class="col"><h4><span class="dot" style="background:#4E9BE5"></span>DND Hours <span class="small">(click name)</span></h4>'+
        (dndRows.length?'':'<div class="small">No DND activity.</div>')+
        '<div style="flex:1">'+bars(dndRows,'#4E9BE5',function(v){return v+' h';},null,true)+'</div></div>'+
      '</div></div>';
  }
  var curW = cur(), prevW = prevWeek();
  var body = '<div class="two-week-scroll">'+boBlock(curW)+(prevW?boBlock(prevW):'')+'</div>';
  return slide(6,'Back Office Hours — 2-Week Overview','Back-office & DND hours per agent (current left, previous right)',
    '<div style="display:flex;flex-direction:column;min-height:0;flex:1">'+body+'</div>');
}

/* ================= SLIDE 7 — Team Weekly Performance (2-week) ================= */
function s7(){
  function byAgent(arr){ var m={}; (arr||[]).forEach(function(c){ m[c.a]=c; }); return m; }
  function avgPick(arr){ if(!arr.length) return null; return arr.reduce(function(a,b){return a+(b.pickupRate||0);},0)/arr.length; }
  function avgAht(arr){ var secs=arr.map(function(b){return ahtToSec(b.aht);}).filter(function(x){return x!=null && !isNaN(x);}); if(!secs.length) return null; return secs.reduce(function(a,b){return a+b;},0)/secs.length; }
  // inline WO-W indicator. goodUp=true => higher is better (pick up). For AHT, lower is better.
  function ind(cur, prev, goodUp){
    if(cur==null || prev==null) return '';
    var d = cur - prev;
    if(d===0) return '<span class="ind flat">• 0</span>';
    var dCls = d>0 ? (goodUp?'up':'down') : (goodUp?'down':'up');
    return '<span class="ind '+dCls+'">'+(d>0?'▲':'▼')+' '+Math.abs(d).toFixed(1)+'</span>';
  }

  function wkBlock(w){
    var t = w.team||{};
    var cs = t.callStats||[];
    // compare to the week right before THIS week (so each column has its own trend)
    var pcs = (w.prev && weeks[w.prev]) ? ((weeks[w.prev].team||{}).callStats||[]) : [];
    var pm = byAgent(pcs);
    var ap=avgPick(cs), aa=avgAht(cs);
    var apP=avgPick(pcs), aaP=avgAht(pcs);
    var krow = '<div class="kpis">'+
      kpi('Avg Pick Up', ap!=null? ap.toFixed(1)+'%':'—', apP!=null? ind(ap,apP,true):'')+
      kpi('Avg AHT', aa!=null? secToAht(aa):'—', aaP!=null? indAht(aa,aaP):'')+'</div>';
    var tr = '<tr><th>Agent</th><th>Attempts</th><th>Picked</th><th>Pick Up %</th><th>AHT</th></tr>';
    var tb = cs.map(function(cc){
      var pc = pm[cc.a]||{};
      var pu = cc.pickupRate, ppu = pc.pickupRate;
      var ahtS = ahtToSec(cc.aht), pahtS = ahtToSec(pc.aht);
      function cellCls(cur, prev, goodUp){
        if(cur==null||prev==null) return '';
        var d = cur - prev; if(d===0) return '';
        var good = goodUp ? d>0 : d<0;
        return good ? ' cell-good' : ' cell-bad';
      }
      return '<tr><td>'+esc(cc.a)+'</td>'+
        '<td>'+(cc.attempts!=null?num(cc.attempts):'—')+'</td>'+
        '<td>'+(cc.pickedUp!=null?num(cc.pickedUp):'—')+'</td>'+
        '<td class="'+(pu!=null&&ppu!=null?cellCls(pu,ppu,true):'')+'">'+(pu!=null?pu+'%':'—')+(pu!=null&&ppu!=null? ind(pu,ppu,true):'')+'</td>'+
        '<td class="'+(ahtS!=null&&pahtS!=null?cellCls(ahtS,pahtS,false):'')+'">'+(cc.aht?esc(cc.aht):'—')+(ahtS!=null&&pahtS!=null? indAht(ahtS,pahtS):'')+'</td></tr>';
    }).join('') || '<tr><td colspan="5" class="small">No call productivity data.</td></tr>';
    var curCls = (w===weeks[sel]) ? ' wk-cur' : '';
    return '<div class="wkblock'+curCls+'"><div class="wklabel"><span class="wkdot '+(w===weeks[cur().prev]?'wkprev':'wkcur')+'"></span><b>'+esc(w.label)+'</b></div>'+
      krow+'<div class="scrollbox"><table><thead>'+tr+'</thead><tbody>'+tb+'</tbody></table>'+
      '<div class="small">▲/▼ vs '+((w.prev&&weeks[w.prev])?weeks[w.prev].label:'prev')+'. Pick Up: ▲=better; AHT: ▼=better.</div></div></div>';
  }
  // helper for AHT (lower is better)
  function indAht(curSec, prevSec){
    if(curSec==null||prevSec==null) return '';
    var d = curSec - prevSec;
    if(d===0) return '<span class="ind flat">• 0</span>';
    var dCls = d<0 ? 'up' : 'down';  // lower AHT = up(good)
    return '<span class="ind '+dCls+'">'+(d<0?'▼':'▲')+' '+Math.abs(d).toFixed(0)+'s</span>';
  }
  var curW = cur(), prevW = prevWeek();
  var body = '<div class="two-week-scroll">'+wkBlock(curW)+(prevW?wkBlock(prevW):'')+'</div>';
  return slide(7,'Team Weekly Performance — 2-Week Overview','CSR call productivity, current left (pink) & previous right — ▲/▼ = change vs prior week',
    '<div style="display:flex;flex-direction:column;min-height:0;flex:1">'+body+'</div>');
}

/* ================= SLIDE 8 — Daily Email Support Productivity ================= */
function s8(){
  var t = cur().team||{}, pt = prevWeek()?prevWeek().team:null;
  var dm = t.dailyEmailTickets || {days:[], agents:[]};
  var days = dm.days || ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  var agents = dm.agents || [];
  var totalTickets = agents.reduce(function(a,b){return a+(b.total||0);},0);
  var krow = '<div class="kpis">'+
    kpi('Total Tickets', num(totalTickets), 'handled this week','accent')+
    kpi('Agents Active', num(agents.filter(function(a){return a.total>0;}).length), 'who handled tickets')+
    kpi('Agents on Record', num(agents.length), 'total in team')+'</div>';
  var th = '<tr><th>Agent</th>' + days.map(function(d){return '<th>'+d+'</th>';}).join('') + '<th>Total</th></tr>';
  var tb = agents.map(function(r,i){
    return '<tr><td>'+esc(r.a)+'</td>' + days.map(function(d){
      var cell = r.tickets && r.tickets[d];
      return '<td>'+(cell!=null?num(cell):'?')+'</td>';
    }).join('') + '<td><b>'+(r.total!=null?num(r.total):'?')+'</b></td></tr>';
  }).join('') || '<tr><td colspan="'+(days.length+2)+'" class="small">No email support records for this week.</td></tr>';
  var body = krow + '<div class="scrollbox"><table><thead>'+th+'</thead><tbody>'+tb+'</tbody></table></div>'+
    '<div class="small">Tickets handled per day by each agent. Total = weekly sum.</div>';
  return slide(8,'Daily Email Support Productivity','Tickets handled per day by each agent','<div style="display:flex;flex-direction:column;gap:16px;min-height:0;flex:1">'+body+'</div>');
}

/* ================= SLIDE 9 — Scorecard Record (2-week) ================= */
function s9(){
  // Builds a readable reason why the top CSR leads, comparing their components vs the team average.
  function avgOf(arr,k){ var vals=[]; (arr||[]).forEach(function(x){ if(x[k]!=null && !isNaN(x[k])) vals.push(x[k]); }); return vals.length? vals.reduce(function(a,b){return a+b;},0)/vals.length : null; }
  function explainTop(top, rows){
    var parts = [];
    var totAvg = avgOf(rows,'total'), attAvg = avgOf(rows,'att'), prodAvg = avgOf(rows,'prod'), weAvg = avgOf(rows,'we'), qualAvg = avgOf(rows,'qual');
    if(totAvg!=null && top.total!=null) parts.push('highest overall <b>'+top.total+'%</b> vs '+totAvg.toFixed(1)+'% team avg');
    if(top.att!=null && attAvg!=null && top.att>attAvg) parts.push('attendance <b>'+top.att+'%</b> (above '+attAvg.toFixed(1)+'% team avg)');
    if(top.qual!=null && qualAvg!=null && top.qual>=qualAvg) parts.push('perfect quality <b>'+top.qual+'%</b>');
    if(top.prod!=null && prodAvg!=null && top.prod>prodAvg) parts.push('productivity <b>'+top.prod+'%</b> (above '+prodAvg.toFixed(1)+'% team avg)');
    var lead = parts.length ? 'leads with '+parts.slice(0,3).join(', ')+'.' : 'tops the ranking by overall score this week.';
    // Work ethic caveat: computed from AHT, inbound call target & pickup rate, so a lower WE is expected to be offset by the volume metrics above.
    if(top.we!=null && weAvg!=null && top.we<weAvg){
      lead += ' Her <b>work ethic is lower</b> ('+top.we+'% vs '+weAvg.toFixed(1)+'% team avg) — that metric weighs her AHT, inbound-call target, and pickup rate — but her far-above-average attendance, full quality, and strong productivity more than make up for it, so she still holds the #1 overall score.';
    }
    return lead;
  }
  function byAgent(arr){ var m={}; (arr||[]).forEach(function(x){ m[x.a]=x; }); return m; }
  function sInd(cur, prev){
    if(cur==null||prev==null) return '';
    var d = cur - prev;
    if(d===0) return '<span class="ind flat">• 0</span>';
    var dCls = d>0 ? 'up' : 'down';
    return '<span class="ind '+dCls+'">'+(d>0?'▲':'▼')+' '+Math.abs(d).toFixed(1)+'</span>';
  }
  function wkBlock(w){
    var t = w.team||{};
    var rows = t.rank||[];
    var top = rows[0];
    var pRank = (w.prev && weeks[w.prev]) ? byAgent((weeks[w.prev].team||{}).rank) : {};
    var krow = '<div class="kpis">'+
      kpi('Top CSR', top?'<span style="font-size:19px">'+esc(top.a)+'</span>':'—', top? (top.total+'% this week'):'','accent')+
      kpi('Team Avg Score', (t.avgOverall||0)+'%', '')+'</div>';
    var tr = '<tr><th>Rank</th><th>Agent</th><th>Attendance</th><th>Quality</th><th>Productivity</th><th>Work Ethic</th><th class="th-total">TOTAL</th></tr>';
    var tb = rows.map(function(r,i){
      var hl = (i===0)?' style="background:#FFF0F6"':'';
      var pt = pRank[r.a]||{};
      return '<tr'+hl+'><td>'+(i+1)+'</td><td>'+esc(r.a)+'</td>'+
        '<td>'+(r.att!=null?r.att+'%':'—')+'</td>'+
        '<td>'+(r.qual!=null?r.qual+'%':'—')+'</td>'+
        '<td>'+(r.prod!=null?r.prod+'%':'—')+'</td>'+
        '<td>'+(r.we!=null?r.we+'%':'—')+'</td>'+
        '<td class="td-total"><span class="tot-val">'+r.total+'%</span>'+(pt.total!=null? sInd(r.total, pt.total):'')+'</td></tr>';
    }).join('') || '<tr><td colspan="7" class="small">No scorecard for this week.</td></tr>';
    var curCls = (w===weeks[sel]) ? ' wk-cur' : '';
    var topNote = (w===weeks[sel] && top) ? '<div class="top-csr-note"><b>🏆 Why '+esc(top.a)+' is Top CSR:</b> '+explainTop(top, rows)+'</div>' : '';
    return '<div class="wkblock'+curCls+'"><div class="wklabel"><span class="wkdot '+(w===weeks[cur().prev]?'wkprev':'wkcur')+'"></span><b>'+esc(w.label)+'</b></div>'+
      krow+'<div class="scrollbox"><table><thead>'+tr+'</thead><tbody>'+tb+'</tbody></table>'+
      topNote+
      '<div class="small">▲/▼ on TOTAL = change vs '+((w.prev&&weeks[w.prev])?weeks[w.prev].label:'prev')+'. Scores not capped.</div></div></div>';
  }
  var curW = cur(), prevW = prevWeek();
  var body = '<div class="two-week-scroll">'+wkBlock(curW)+(prevW?wkBlock(prevW):'')+'</div>';
  return slide(9,'Scorecard Record — 2-Week Overview','Current week left (pink) & previous right — ▲/▼ = total-score change vs prior week',
    '<div style="display:flex;flex-direction:column;min-height:0;flex:1">'+body+'</div>');
}

var ALL_SLIDES = [s1,s2,s3,s4,s5,s6,s7,s8,s9];
// Optional slide filter: set window.__REPORT_SLIDES to a 1-based array of slide
// indices to render (e.g. [2,3,4,5,6] to skip slide 1 and the last 2). When unset,
// all 9 slides render. This lets the Call EOD dashboard reuse this same deck.js
// while showing only the call slides, and stay in sync with layout changes here.
var SLIDES = (window.__REPORT_SLIDES && window.__REPORT_SLIDES.length)
  ? window.__REPORT_SLIDES.map(function(i){ return ALL_SLIDES[i-1]; })
  : ALL_SLIDES;

/* ---------- nav ---------- */
function render(){
  if(!sel){ document.getElementById('deck').innerHTML='<div class="small" style="padding:40px">No report data loaded.</div>'; return; }
  si = Math.max(0, Math.min(si, SLIDES.length-1));
  var holder = document.getElementById('deck');
  holder.innerHTML = SLIDES[si]();
  var catSel = holder.querySelector('#catDrvSel');
  if(catSel){ catSel.onchange = function(){ __renderCatDrivers(catSel.value); }; }
  var act = holder.querySelector('.slide'); if(act) act.classList.add('active');
  // renumber the slide badge to its position in the (possibly filtered) deck
  var sn = holder.querySelector('.snum'); if(sn) sn.textContent = (si+1);
  var dots = document.getElementById('dots');
  if(dots){
    dots.innerHTML = SLIDES.map(function(f,i){
      return '<span class="dot'+(i===si?' on':'')+'" data-i="'+i+'" title="Slide '+(i+1)+'"></span>';
    }).join('');
    dots.querySelectorAll('.dot').forEach(function(d){ d.onclick=function(){ si=+d.getAttribute('data-i'); render(); }; });
  }
}
function goTo(i){ si = Math.max(0, Math.min(SLIDES.length-1, i)); render(); }
/* exposed for png-export.js */
window.__goTo = goTo;
window.__slideCount = function(){ return SLIDES.length; };
function next(){ goTo(si+1); }
function prev(){ goTo(si-1); }

/* ---------- wire ---------- */
window.addEventListener('DOMContentLoaded', function(){
  var selEl = document.getElementById('weekSel');
  selEl.innerHTML = order.slice().reverse().map(function(w){
    return '<option value="'+w+'"'+(w===sel?' selected':'')+'>'+esc(weeks[w].label)+'</option>';
  }).join('');
  selEl.onchange = function(){ sel = selEl.value; si=0; render(); };
  document.getElementById('btnPrint').onclick = function(){ window.print(); };
  document.getElementById('btnFull').onclick = function(){
    if(document.fullscreenElement){ document.exitFullscreen(); } else { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(function(){}); }
  };
  var bp=document.getElementById('btnPrev'), bn=document.getElementById('btnNext');
  if(bp) bp.onclick = prev;
  if(bn) bn.onclick = next;
  document.addEventListener('keydown', function(e){
    if(e.target && e.target.tagName==='SELECT') return;
    if(e.key==='ArrowRight'||e.key==='PageDown'){ next(); }
    else if(e.key==='ArrowLeft'||e.key==='PageUp'){ prev(); }
    else if(e.key==='Home'){ goTo(0); }
    else if(e.key==='End'){ goTo(SLIDES.length-1); }
  });
  document.getElementById('deck').addEventListener('click', function(e){
    // interactive lightbox clicks (agent names on slide 6, IVR branches on slide 2)
    var agentEl = e.target.closest('[data-agent]');
    if(agentEl){
      openLightbox(agentEl.getAttribute('data-agent'), 'Daily back-office & DND hours — '+esc(weeks[sel].label), agentDailyLightbox(agentEl.getAttribute('data-agent')));
      return;
    }
    var ivrEl = e.target.closest('[data-ivr]');
    if(ivrEl){
      var ch = ivrEl.getAttribute('data-channel'), br = ivrEl.getAttribute('data-ivr');
      openLightbox(br, ch+' IVR — hourly calls received — '+esc(weeks[sel].label), ivrBranchLightbox(ch, br));
      return;
    }
    // don't hijack clicks on interactive controls (dropdowns, dot nav, tables, foot)
    if(e.target.closest('.dot') || e.target.closest('.foot') || e.target.closest('table') || e.target.closest('.scrollbox') || e.target.tagName==='SELECT' || e.target.closest('label') || e.target.closest('.dd-wrap')) return;
    var r = document.getElementById('deck').getBoundingClientRect();
    if(e.clientX > r.left + r.width*0.55){ next(); } else { prev(); }
  });
  render();
});

})();