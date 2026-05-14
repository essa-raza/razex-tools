import { useCallback, useRef, useState } from "react";

export default function useFileDrop(onFilesDrop) {
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const stopEvent = useCallback((event) => {
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const onDragEnter = useCallback((event) => {
    stopEvent(event);
    dragDepthRef.current += 1;
    setIsDragging(true);
  }, [stopEvent]);

  const onDragOver = useCallback((event) => {
    stopEvent(event);
    if (!isDragging) {
      setIsDragging(true);
    }
  }, [isDragging, stopEvent]);

  const onDragLeave = useCallback((event) => {
    stopEvent(event);
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);

    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  }, [stopEvent]);

  const onDrop = useCallback((event) => {
    stopEvent(event);
    dragDepthRef.current = 0;
    setIsDragging(false);

    const files = Array.from(event.dataTransfer?.files || []);
    if (files.length > 0) {
      onFilesDrop(files);
    }
  }, [onFilesDrop, stopEvent]);

  return {
    isDragging,
    dropZoneProps: {
      onDragEnter,
      onDragOver,
      onDragLeave,
      onDrop,
    },
  };
}
