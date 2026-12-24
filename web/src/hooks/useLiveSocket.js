import { useEffect, useRef, useState } from "react";
import { openSocket } from "../services/websocketService";

export function useLiveSocket(path, { onMessage, onReconnect } = {}) {
  const handlersRef = useRef({ onMessage, onReconnect });
  const [openPath, setOpenPath] = useState(null);

  useEffect(() => {
    handlersRef.current = { onMessage, onReconnect };
  }, [onMessage, onReconnect]);

  useEffect(() => {
    if (!path) {
      return undefined;
    }

    const socket = openSocket(path, {
      onOpen: ({ again }) => {
        setOpenPath(path);
        if (again) {
          handlersRef.current.onReconnect?.();
        }
      },
      onClose: () => setOpenPath(null),
      onMessage: (message) => handlersRef.current.onMessage?.(message),
    });

    return () => socket.close();
  }, [path]);

  return Boolean(path) && openPath === path;
}
