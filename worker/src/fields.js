import { ApiError } from "./http.js";

class InvalidField extends Error {}

export function integer({ min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  return (value) => {
    const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
    if (!Number.isSafeInteger(number) || number < min || number > max) {
      throw new InvalidField(
        max === Number.MAX_SAFE_INTEGER ? "Debe ser un número entero" : `Debe ser un entero entre ${min} y ${max}`
      );
    }
    return number;
  };
}

export function text(max, min = 0) {
  return (value) => {
    if (typeof value !== "string" || value.length > max || value.length < min) {
      throw new InvalidField(`Debe ser un texto de hasta ${max} caracteres`);
    }
    return value;
  };
}

export function trimmedText(max) {
  const read = text(max);
  return (value) => read(typeof value === "string" ? value.trim() : value);
}

export function flag(value) {
  if (value === true || value === "true") {
    return true;
  }
  if (value === false || value === "false") {
    return false;
  }
  throw new InvalidField("Debe ser verdadero o falso");
}

export function percent(value) {
  if (typeof value !== "number" || !(value >= 0 && value <= 100)) {
    throw new InvalidField("Debe ser un número entre 0 y 100");
  }
  return value;
}

export function oneOf(values) {
  return (value) => {
    if (!values.includes(value)) {
      throw new InvalidField(`Debe ser uno de estos valores: ${values.join(", ")}`);
    }
    return value;
  };
}

export function smallObject(maxBytes) {
  return (value) => {
    if (!isObject(value)) {
      throw new InvalidField("Debe ser un objeto");
    }
    if (new TextEncoder().encode(JSON.stringify(value)).length > maxBytes) {
      throw new InvalidField("Es demasiado grande");
    }
    return value;
  };
}

export function fieldsOf(shape) {
  return (value) => readFields(value, shape);
}

export const required = (read) => ({ read });
export const withDefault = (read, fallback) => ({ read, fallback });
export const nullable = (read) => ({ read, fallback: null, isNullable: true });

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function invalid(field, message) {
  return new ApiError(422, [{ loc: ["body", field], msg: message }]);
}

export function readFields(raw, shape, { isPatch = false, isStrict = false } = {}) {
  if (!isObject(raw)) {
    throw new ApiError(422, "Faltan los datos o no son válidos");
  }

  const unknown = isStrict && Object.keys(raw).find((name) => !Object.hasOwn(shape, name));
  if (unknown) {
    throw invalid(unknown, "Este campo no se puede enviar");
  }

  const fields = {};
  for (const [name, { read, fallback, isNullable }] of Object.entries(shape)) {
    const value = Object.hasOwn(raw, name) ? raw[name] : undefined;
    if (value === undefined) {
      if (isPatch) {
        continue;
      }
      if (fallback === undefined) {
        throw invalid(name, "Falta este dato");
      }
      fields[name] = fallback;
      continue;
    }
    if (value === null && isNullable) {
      fields[name] = null;
      continue;
    }
    try {
      fields[name] = read(value);
    } catch (error) {
      throw error instanceof InvalidField ? invalid(name, error.message) : error;
    }
  }
  return fields;
}

export async function readBody(request, shape, options = {}) {
  const content = await request.text();
  let raw = options.isOptional ? {} : undefined;
  if (content) {
    try {
      raw = JSON.parse(content);
    } catch {
      raw = undefined;
    }
  }
  return readFields(raw, shape, options);
}

const PAGE = { skip: withDefault(integer(), 0), limit: withDefault(integer({ min: 1, max: 200 }), 100) };

export function readQuery(query, shape = {}) {
  const raw = Object.fromEntries([...query].filter(([, value]) => value !== ""));
  const { skip, limit } = readFields(raw, PAGE);
  return { filters: readFields(raw, shape, { isPatch: true }), page: { skip, limit } };
}
