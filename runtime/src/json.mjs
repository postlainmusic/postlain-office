export function assertNoDuplicateJsonKeys(source) {
  let index = 0;
  const whitespace = () => { while (/\s/.test(source[index] || "")) index++; };
  const parseString = () => {
    const start = index++;
    while (index < source.length) {
      if (source[index] === "\\") { index += 2; continue; }
      if (source[index] === '"') { index++; return JSON.parse(source.slice(start, index)); }
      index++;
    }
    throw new Error("invalid_json_string");
  };
  const parseValue = () => {
    whitespace();
    if (source[index] === "{") {
      index++;
      whitespace();
      const keys = new Set();
      if (source[index] === "}") { index++; return; }
      while (index < source.length) {
        whitespace();
        if (source[index] !== '"') throw new Error("invalid_json_object_key");
        const key = parseString();
        if (keys.has(key)) throw new Error("duplicate_json_key");
        keys.add(key);
        whitespace();
        if (source[index++] !== ":") throw new Error("invalid_json_object_separator");
        parseValue();
        whitespace();
        if (source[index] === "}") { index++; return; }
        if (source[index++] !== ",") throw new Error("invalid_json_object_delimiter");
      }
      throw new Error("unterminated_json_object");
    }
    if (source[index] === "[") {
      index++;
      whitespace();
      if (source[index] === "]") { index++; return; }
      while (index < source.length) {
        parseValue();
        whitespace();
        if (source[index] === "]") { index++; return; }
        if (source[index++] !== ",") throw new Error("invalid_json_array_delimiter");
      }
      throw new Error("unterminated_json_array");
    }
    if (source[index] === '"') { parseString(); return; }
    const start = index;
    while (index < source.length && !/[\s,}\]]/.test(source[index])) index++;
    if (start === index) throw new Error("invalid_json_value");
  };
  parseValue();
  whitespace();
  if (index !== source.length) throw new Error("invalid_json_trailing_content");
}
