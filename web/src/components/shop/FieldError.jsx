/** What is wrong with one field; `errors` are keyed like the server's answer. */
export default function FieldError({ name, errors }) {
  return errors[name] ? <p id={`${name}-error`} role="alert" className="mt-1.5 text-sm text-red-600 dark:text-red-400">{errors[name]}</p> : null;
}
