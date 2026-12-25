const NAME = "reto-irk-overlay";

export function openOverlayChannel(onMessage) {
  const channel = new BroadcastChannel(NAME);
  channel.onmessage = (event) => onMessage?.(event.data);
  return channel;
}
