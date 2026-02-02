"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleTimedViolation = void 0;
const handleTimedViolation = (violators, executorId, targetId, duration) => {
    setTimeout(() => {
        try {
            violators[executorId] = violators[executorId].filter(id => id !== targetId);
            if (!violators[executorId].length)
                delete violators[executorId];
        }
        catch (e) {
        }
    }, duration);
};
exports.handleTimedViolation = handleTimedViolation;
