const count = Number(process.argv[2] ?? 100);
if (!Number.isSafeInteger(count) || count < 1 || count > 1_000_000) {
  throw new RangeError('Fixture count must be an integer from 1 to 1,000,000');
}

for (let index = 0; index < count; index += 1) {
  const dimensions = 3 + (index % 384);
  const position = Array.from({ length: dimensions }, (_, axis) => (index + axis) / 10);
  const velocity = Array.from({ length: dimensions }, (_, axis) => (axis + 1) / 100);
  const acceleration = Array.from({ length: dimensions }, (_, axis) => (index % 7 - axis) / 1000);
  const deltaTime = 0.016;
  const expectedFirstCoordinate = position[0] + (velocity[0] + acceleration[0] * deltaTime) * deltaTime;
  process.stdout.write(`${JSON.stringify({ id: index, dimensions, position, velocity, acceleration, deltaTime, expectedFirstCoordinate })}\n`);
}
