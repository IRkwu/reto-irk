export function createTurns() {
  let lastTurn = Promise.resolve();
  return function takeTurn(task) {
    const turn = lastTurn.then(task);
    lastTurn = turn.catch(() => {});
    return turn;
  };
}
