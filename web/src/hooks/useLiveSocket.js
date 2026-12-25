import { useEffect, useRef, useState } from "react";
import { refreshCurrentUser } from "../services/authService";
import { openSocket } from "../services/websocketService";

export function useLiveSocket(path, { onMessage, onReconnect, isPrivate = false } = {}) {
  const handlersRef = useRef({ onMessage, onReconnect });
  const [openPath, setOpenPath] = useState(null);

  useEffect(() => {
    handlersRef.current = { onMessage, onReconnect };
  }, [onMessage, onReconnect]);

  useEffect(() => {
    if (!path) {
      return undefined;
    }

    let isOpen = false;
    const socket = openSocket(path, {
      isPrivate,
      onOpen: ({ again }) => {
        isOpen = true;
        setOpenPath(path);
        if (again) {
          handlersRef.current.onReconnect?.();
        }
      },
      onClose: () => {
        if (isPrivate && !isOpen) {
          refreshCurrentUser().catch(() => {});
        }
        isOpen = false;
        setOpenPath(null);
      },
      onMessage: (message) => handlersRef.current.onMessage?.(message),
    });

    return () => socket.close();
  }, [path, isPrivate]);

  return Boolean(path) && openPath === path;
}
