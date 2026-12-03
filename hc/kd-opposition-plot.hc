#!/usr/bin/env hc
```
Cnout plots: a pure HC projection of the nine scaled-integer rows from
kd-opposition.hc. Return MAML element trees; MAML.render serializes them.
No browser, host chart library, negative native counts or floating point.
Coordinates are chosen display parameters, not part of the experiment.
The dyadic x positions are equally spaced (log2 N); y is linear.
Independent conventional limits are labeled reference lines only.
```
.xs [70,135,200,265,330,395,460,525,590];
.y (.v, .top, .unit) ^ {
  .delta ((top - v).##);
  40 + (((delta - (delta %% unit)) / unit).##)
};
.points {.args _; .vs (args .0); .top (args .1); .unit (args .2);
  (((xs |&| vs) & {.p _; “” (p .0) “,” (y [(p .1),top,unit]) “ ”}) | “”)
};
.series {.args _; .vs (args .0); .top (args .1); .unit (args .2); .color (args .3); .name (args .4); .legend (args .5);
  [.tag “g”;
    [.tag “polyline”; .points (points [vs,top,unit]); .fill “none”; .stroke color; .stroke-width 3;],
    [.tag “text”; .x 70; .y legend; .fill color; name]]
};
.reference {.args _; .value (args .0); .top (args .1); .unit (args .2); .color (args .3); .name (args .4); .legend (args .5);
  .yy (y [value,top,unit]);
  [.tag “g”;
    [.tag “line”; .x1 70; .y1 yy; .x2 590; .y2 yy; .stroke color; .stroke-dasharray “5 5”;],
    [.tag “text”; .x 350; .y legend; .fill color; name]]
};
.chart {.args _; .title (args .0); .rs (args .1); .top (args .2); .unit (args .3); .ticks (args .4); .labels (args .5); .curves (args .6);
  .xlabels ((xs |&| rs) & {.p _; .r (p .1); [.tag “text”; .x (p .0); .y 310; .text-anchor “middle”; (r .0)]});
  .ylabels ((ticks |&| labels) & {.p _; [.tag “text”; .x 60; .y (y [(p .0),top,unit]); .text-anchor “end”; (p .1)]});
  .base [.tag “svg”; .xmlns “http://www.w3.org/2000/svg”; .viewBox “0 0 660 390”; .width 660; .height 390; .role “img”; .aria-label title; .font-family “sans-serif”; .font-size 13;
    [.tag “title”; title],
    [.tag “rect”; .width 660; .height 390; .fill “white”;],
    [.tag “text”; .x 330; .y 24; .text-anchor “middle”; .font-size 18; title],
    [.tag “line”; .x1 70; .y1 40; .x2 70; .y2 290; .stroke “black”;],
    [.tag “line”; .x1 70; .y1 290; .x2 590; .y2 290; .stroke “black”;],
    [.tag “text”; .x 330; .y 330; .text-anchor “middle”; “N (dyadic refinement; log2 spacing)”]];
  curves | (ylabels | (xlabels | base))
};
.pi {.rs _; .top 400000000; .unit 400000; .vs (rs & {_ .2});
  .curves [
    (series [vs,top,unit,“#1769aa”,“K/N (first crossing)”,352]),
    (reference [314159265,top,unit,“#555555”,“pi = 3.14159265”,352])];
  chart [“Multiplying our way to pi”,rs,top,unit,[300000000,325000000,350000000,375000000,400000000],[“3”,“3.25”,“3.5”,“3.75”,“4”],curves]
};
.natural {.rs _; .top 2500000000; .unit 10000000; .stopped (rs & {_ .3}); .balanced (rs & {_ .4});
  .curves [
    (series [stopped,top,unit,“#1769aa”,“Stopped natural ratio”,352]),
    (series [balanced,top,unit,“#087c54”,“Balanced natural ratio”,372]),
    (reference [2314069263,top,unit,“#1769aa”,“exp(pi) = 23.14069263”,352]),
    (reference [2414069263,top,unit,“#087c54”,“exp(pi)+1 = 24.14069263”,372])];
  chart [“Natural readings of KD opposition”,rs,top,unit,[0,500000000,1000000000,1500000000,2000000000,2500000000],[“0”,“5”,“10”,“15”,“20”,“25”],curves]
};
