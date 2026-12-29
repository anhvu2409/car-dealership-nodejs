import estimate from './estimate';

test('zero interest preserves principal, no payment at 100% down', () => {
  expect(estimate(600000000, 20, 0, 60)).toEqual({upfront:120000000,principal:480000000,monthly:8000000,interest:0});
  expect(estimate(600000000, '100', '8', '60').monthly).toBe(0);
});

test('fixed payments and input boundaries', () => {
  expect(estimate(100000000,0,12,1).monthly).toBe(101000000);
  expect(estimate(100000000,101,12,12)).toBeNull();
  expect(estimate(100000000,'',12,12)).toBeNull();
  expect(estimate(100000000,20,-1,12)).toBeNull();
});
