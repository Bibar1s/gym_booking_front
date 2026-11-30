export function passwordIssue(password) {
  if (!/^[A-Za-z0-9!@#$%^&*()\-_=+\[\]{};:,.?/~]{9,72}$/.test(password))
    return 'Используйте 9–72 символа: латиницу, цифры и разрешённые спецсимволы.';
  if (
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[!@#$%^&*()\-_=+\[\]{};:,.?/~]/.test(password)
  )
    return 'Добавьте заглавную и строчную буквы, цифру и спецсимвол.';
  const lower = password.toLowerCase();
  if (/(.)\1\1/.test(lower) || /(.{2,4})\1\1/.test(lower))
    return 'Уберите повторяющиеся символы или блоки.';
  for (const sequence of [
    'abcdefghijklmnopqrstuvwxyz',
    '01234567890',
    'qwertyuiop',
    'asdfghjkl',
    'zxcvbnm',
  ]) {
    for (const direction of [sequence, [...sequence].reverse().join('')]) {
      for (let i = 0; i <= direction.length - 4; i++)
        if (lower.includes(direction.slice(i, i + 4)))
          return 'Уберите последовательности букв, цифр или клавиш.';
    }
  }
  const normalize = (value) =>
    value
      .toLowerCase()
      .replace(
        /[@4031!$57]/g,
        (c) => ({ '@': 'a', 4: 'a', 0: 'o', 3: 'e', 1: 'i', '!': 'i', $: 's', 5: 's', 7: 't' })[c],
      )
      .replace(/[^a-z]/g, '');
  const weak = [
    'password',
    'passwd',
    'passw0rd',
    'qwerty',
    'qwert',
    'qwertyuiop',
    'qwery',
    'admin',
    'administrator',
    'welcome',
    'letmein',
    'iloveyou',
    'football',
    'monkey',
    'dragon',
    'abcabc',
    'changeme',
    'default',
    'secret',
    'test',
    'guest',
    'gymbooking',
  ];
  if (weak.some((word) => normalize(password).includes(normalize(word))))
    return 'Выберите пароль без распространённых слов.';
  return '';
}
