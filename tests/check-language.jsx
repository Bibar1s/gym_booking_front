import assert from 'node:assert/strict';
import React from 'react';
import { localizeTree, translate, translations } from '../src/i18n.jsx';
const checks = [
  ['Русский', () => assert.equal(translate('Расписание', 'ru'), 'Расписание')],
  ['English', () => assert.equal(translate('Расписание', 'en'), 'Schedule')],
  ['Қазақша', () => assert.equal(translate('Расписание', 'kk'), 'Кесте')],
  [
    'Подсказки',
    () =>
      assert.equal(localizeTree(<input placeholder="Имя" />, 'en').props.placeholder, 'First name'),
  ],
  [
    'Доступные подписи',
    () =>
      assert.equal(
        localizeTree(<input aria-label="Пароль" />, 'kk').props['aria-label'],
        'Құпиясөз',
      ),
  ],
  [
    'Обработчики',
    () => {
      const fn = () => {};
      assert.equal(localizeTree(<button onClick={fn} />, 'en').props.onClick, fn);
    },
  ],
  [
    'Данные формы',
    () => assert.equal(localizeTree(<input value="Dana" readOnly />, 'kk').props.value, 'Dana'),
  ],
  [
    'Исходный текст',
    () =>
      assert.equal(
        localizeTree(<p data-original>Расписание</p>, 'en').props.children,
        'Расписание',
      ),
  ],
  [
    'Вложенный текст',
    () =>
      assert.equal(
        localizeTree(
          <div>
            <button>Сохранить</button>
          </div>,
          'en',
        ).props.children.props.children,
        'Save',
      ),
  ],
  [
    'Полнота словаря',
    () => {
      for (const entry of Object.values(translations))
        for (const lang of ['ru', 'kk', 'en']) assert.ok(entry[lang]);
    },
  ],
];
const results = checks.map(([name, test]) => {
  test();
  return name;
});
console.log(results.length + '/10 language checks PASS');
