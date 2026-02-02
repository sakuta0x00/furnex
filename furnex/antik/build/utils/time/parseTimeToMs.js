"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseTimeToMs = void 0;
const is_numeric = (str) => {
    return /^\d+$/.test(str);
};
const parseTimeToMs = (hardduration) => {
    hardduration = hardduration.split(" ").join("");
    let usedtimes = [];
    let currentitem = '';
    let duration = 0;
    const objtimes = {};
    for (let item of hardduration) {
        if (is_numeric(item)) {
            currentitem += item;
        }
        else {
            if (!usedtimes.includes(item)) {
                if (typeof currentitem === "string") {
                    objtimes[item] = parseInt(currentitem);
                }
                currentitem = [];
                usedtimes.push(item);
            }
        }
    }
    duration += (objtimes.d || 0) * 24 * 60 * 60;
    duration += (objtimes.h || 0) * 60 * 60;
    duration += (objtimes.m || 0) * 60;
    duration += (objtimes.s || 0);
    return duration * 1000;
};
exports.parseTimeToMs = parseTimeToMs;
