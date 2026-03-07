"use strict";

var url = require("url");
var store = require("./store");

function jsonResponse(res, data) {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
}

function handleApi(req, data, res) {
    var events = store.getEvents(data.reqId);
    jsonResponse(res, { events: events });
}

module.exports = function (
    /** @type {Whistle.PluginServer} */ server,
    /** @type {Whistle.PluginOptions} */ options
) {
    const common = options.require("./lib/util/common");
    server.on("request", function (req, res) {
        var parsed = url.parse(req.url, true);
        var pathname = parsed.pathname;

        if (pathname === "/cgi-bin/sse-frames") {
            common.readStream(req, (/** @type {Buffer} */ body) => {
                const json = JSON.parse(body.toString());
                handleApi(req, json, res);
            });

            return;
        }
    });
};
