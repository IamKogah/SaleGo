const {test} = require('node:test');
const assert = require('node:assert/strict');
const {review} = require('./partner-review.cjs');
const check = fields => review({history:['closed'], candidate:'new', capacity:2,
  durationDays:3, start:'2028-02-28', approved:true, verified:true, ...fields});
test('inclusive calendar dates and manual decision', () => {
  assert.deepEqual(check({}), {status:'manual-review',endInclusive:'2028-03-01'});
  assert.equal(check({durationDays:1}).endInclusive,'2028-02-28');
});
test('prior admissions count even after closure', () => {
  assert.equal(check({candidate:'closed'}).status,'duplicate');
  assert.equal(check({capacity:1}).status,'waitlist');
});
test('inconsistent records require reconciliation', () => {
  for (const history of [['a','a'],['a','b','c'],[' '],Array(1)])
    assert.equal(check({history}).status,'audit');
});
test('missing approval or verification cannot advance', () => {
  for (const fields of [{approved:'true'},{verified:false},{approved:undefined}])
    assert.equal(check(fields).status,'pending');
});
test('invalid inputs fail closed', () => {
  for (const fields of [{start:'2027-02-29'},{history:null},{durationDays:0},{capacity:1.5}])
    assert.equal(check(fields).status,'invalid');
});
