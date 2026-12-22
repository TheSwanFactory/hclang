#!/usr/bin/env hc
`Import the bundled MAML module. The source is ordinary HC and the
testdoc runs under the standard resource host.`
MAML <- './hc/maml.hc';

; MAML.escape “é😀 &<>"'”
# “é😀 &amp;&lt;&gt;&quot;&#39;”
; MAML.escape “”
# “”
; MAML.escape $$.maml.cr
# “&#13;”
; MAML.render [.tag “p”; “Hello <world> & friends”]
# “<p>Hello &lt;world&gt; &amp; friends</p>”
; MAML.render [.tag “p”; .title “a"b'&<>”; “safe”]
# “<p title="a&quot;b&#39;&amp;&lt;&gt;">safe</p>”
; MAML.render [.tag “div”; .id “outer”; “start”, [.tag “strong”; 42], “end”]
# “<div id="outer">start<strong>42</strong>end</div>”
; MAML.render [.tag “br”;]
# “<br>”
; MAML.render [.tag “p”; ._secret “hidden”; “visible”]
# “<p>visible</p>”
; MAML.render [.tag “p”; “&amp;”]
# “<p>&amp;amp;</p>”
; MAML.render [.tag “br”; “not allowed”]
# $!.maml-void-children
; MAML.render [.tag “p><script”;]
# $!.maml-tag-name
; MAML.render [.tag “script”; “x”]
# $!.maml-raw-text
; MAML.render [.tag “p”; [.tag “br”; “invalid”]]
# $!.maml-void-children
; MAML.render [.tag “p”; <>]
# $!.maml-text
; MAML.render-at [“leaf”, 64]
# “leaf”
; MAML.render-at [[.tag “div”; “leaf”], 64]
# $!!.maml-depth

`An SVG is an ordinary element tree; attributes preserve their case and
the radius is computed in HC.`
; .picture [.tag “svg”; .xmlns “http://www.w3.org/2000/svg”; .viewBox “0 0 100 100”; .width 160; .height 160; .role “img”; .aria-label “Teal circle”; [.tag “circle”; .cx 50; .cy 50; .r (10 + 15); .fill “teal”;]];
; MAML.render picture
# “<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="160" height="160" role="img" aria-label="Teal circle"><circle cx="50" cy="50" r="25" fill="teal"></circle></svg>”
; .page (MAML.doc [“MAML & SVG”, [[.tag “h1”; “MAML & SVG”], picture]]);
; './maml/index.html' .< page
# './maml/index.html'
; './maml/index.html' | “”
# “<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>MAML &amp; SVG</title></head><body><h1>MAML &amp; SVG</h1><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="160" height="160" role="img" aria-label="Teal circle"><circle cx="50" cy="50" r="25" fill="teal"></circle></svg></body></html>”
