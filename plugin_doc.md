rules: filters

参考
https://wproxy.org/docs/rules/filters.html
过滤响应头：
resH:name=pattern	仅匹配响应头	includeFilter://resH:content-type=json excludeFilter://resH:content-type=/regexp/i

对于sse-frames插件，我们需要匹配响应头`Content-Type: text/event-stream`，因此可以使用以下规则：

```
http://* includeFilter://resH:content-type=text/event-stream pipe://sse-frames
https://* includeFilter://resH:content-type=text/event-stream pipe://sse-frames
```