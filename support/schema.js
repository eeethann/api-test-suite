const Ajv = require('ajv');
const addFormats = require('ajv-formats');
const schemas = require('../schemas');

// strict: a misspelled keyword in a schema is an error, not a rule that silently checks nothing.
const ajv = new Ajv({ allErrors: true, strict: true });
addFormats(ajv);
for (const schema of Object.values(schemas)) ajv.addSchema(schema);

/** Compiles every schema. Returns how many there are. */
function compileAll() {
  return Object.values(schemas).map((schema) => ajv.getSchema(schema.$id)).length;
}

/**
 * A matcher for Playwright's expect:
 *
 *   expect(body).toMatchSchema('product')
 *
 * On failure the message lists every field that is wrong and why, so a broken response can be
 * read from the report without re-running anything.
 */
const matchers = {
  toMatchSchema(received, name) {
    const validate = ajv.getSchema(name);
    if (!validate) throw new Error(`No schema named "${name}". Known: ${Object.keys(schemas).join(', ')}`);

    const pass = validate(received);
    const problems = (validate.errors ?? [])
      .slice(0, 12)
      .map((problem) => `  ${problem.instancePath || '(the response itself)'} ${problem.message}`)
      .join('\n');
    return {
      pass,
      message: () =>
        pass
          ? `The response matches the "${name}" schema, and was expected not to.`
          : `The response does not match the "${name}" schema:\n${problems}`,
    };
  },
};

module.exports = { matchers, compileAll };
