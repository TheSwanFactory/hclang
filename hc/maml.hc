#!/usr/bin/env hc
```
MAML — a Frame is a markup element.

An array's .tag names its element, its other visible metadata names
attributes, and its ordered elements are children. Strings and integers
are text. Rendering is pure; applying a resource publishes its result.
Names and scalar text validation cross the small pure $$.maml boundary;
character escaping, serialization, recursive traversal and doc construction
are HC.
```
.is-array {_ ~ ([].<>)};
.is-string {_ ~ (“”.<>)};

.join-rendered {.parts _;
  .bad (parts &| {.part _; (is-string part) ? {[]} : {[part]}});
  (bad.# = 0) ? {parts | “”} : {bad .0}};

.escape-char {.c (“” _);
  (c = “&”) ? {“&amp;”} : {
    (c = “<”) ? {“&lt;”} : {
      (c = “>”) ? {“&gt;”} : {
        (c = “"”) ? {“&quot;”} : {
          (c = “'”) ? {“&#39;”} : {
            (c = $$.maml.cr) ? {“&#13;”} : {c}
          }
        }
      }
    }
  }};

.escape {.value ($$.maml.text _);
  (is-string value) ? {(value & {escape-char _}) | “”} : {value}};

.attr {.pair _;
  “ ” (pair .0) “="” (escape (pair .1)) “"”};

.render-at {.args _; .node (args .0); .depth (args .1);
  (depth .> 64) ? {$!!.maml-depth} : {
    (is-array node) ? {
      .parts ($$.maml.parts node);
      (is-array parts) ? {
        .name (parts .0);
        .close (parts .1);
        .attrs (((parts .2) & {attr _}) | “”);
        .children (node & {.child _; render-at [child, (depth + 1)]});
        .body (join-rendered children);
        (is-string body) ? {
          “<” name attrs “>” body ((close = “”) ? {“”} : {“</” close “>”})
        } : {body}
      } : {parts}
    } : {escape node}
  }};

.render {render-at [_, 0]};

```
Document is a convenience constructor for an HTML5 shell. Render accepts
an element or text; doc accepts [title, body-children], where the
second argument is an array of children (not a pre-rendered string).
```
.doc {.args _; .title (args .0); .children (args .1);
  .body (children | [.tag “body”;]);
  .root [.tag “html”; .lang “en”;
    [.tag “head”; [.tag “meta”; .charset “utf-8”;], [.tag “title”; title]],
    body];
  .rendered (render root);
  (is-string rendered) ? {“<!DOCTYPE html>” rendered} : {rendered}};

