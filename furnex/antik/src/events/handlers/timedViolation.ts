import {Violators} from "../../types";

export const handleTimedViolation = (violators: Violators, executorId: string, targetId: string, duration: number) => {
  setTimeout(() => {
    try {
      violators[executorId] = violators[executorId].filter(id => id !== targetId)
      if (!violators[executorId].length) delete violators[executorId]
    } catch (e) {

    }
  }, duration)
}