# RiskCarrier

Учебное приложение на Angular 22.3.0. Владелец груза входит в систему, размещает груз, сравнивает отклики перевозчиков и сохраняет выбор.

## Запуск

```sh
npm ci
npm start
```

Откройте [localhost:4200](http://localhost:4200) и нажмите «Войти как владелец груза». Для ручного входа используйте `owner@demo.ru` и пароль `demo123`.

## Как работает демо

- В разделе «Мои грузы» есть один готовый пример с тремя откликами.
- На новый груз учебные отклики появляются через 3, 7 и 12 секунд, если перевозчики принимают выбранный тип груза и укладываются в максимальный срок доставки. После выбора перевозчика сбор откликов прекращается.
- У учебных перевозчиков доставка занимает от 2 до 4 дней. Чтобы увидеть пустую выдачу, укажите максимальный срок 1 день.
- Риск показан в учебных баллах от 0 до 100. На балл влияют возраст компании, претензии, наличие в реестре и отклонение ставки от бюджета.
- По умолчанию отклики сортируются по риску, затем по ставке. На экране откликов можно переключиться на сортировку по цене.
- Вход, отклики и расчёт работают локально, с вымышленными данными. Грузы и выбор сохраняются в браузере. При первом запуске созданные вручную грузы из предыдущей версии переносятся из того же браузера и адреса.

## Структура приложения

- В `src/app/modules/auth/pages/login` находится экран входа, в `services` — сервис сессии, а в `guards` — проверки доступа.
- В `src/app/modules/shipments/pages` находятся список грузов, форма размещения и экран откликов. Маршруты раздела объявлены в `shipments.routes.ts`.
- В `src/app/modules/shipments/components` находятся карточки груза и отклика. Страница откликов получает событие выбора от карточки и показывает подтверждение.
- В `src/app/modules/shipments/services` лежат `ShipmentStore`, правила проверки груза и оценки риска, а также перенос данных из предыдущей версии.
- `src/app/layout` содержит оболочку кабинета владельца груза, а `src/app/shared` — общие компоненты и обёртку над хранилищем браузера.

## Проверки

```sh
npm run build
npm test -- --watch=false
```

## Иллюстрация экрана входа

[Фотография лесной трассы](public/freight-road.webp) создана встроенным ImageGen. Запрос для генерации:

> Create an editorial photograph for the sign-in panel of a Russian road-freight logistics operations web app. Wide portrait crop 4:5. Oblique drone view of a single modern unbranded white tractor trailer heading along a clean curving two-lane asphalt highway in a vast textured deep-green pine forest. The truck is clearly defined in the lower middle right. Overcast dusk, muted pine and cold petrol teal, dark natural upper left, sophisticated cinematic editorial photography, real materials, very crisp, restrained contrast and natural colors. Edge-to-edge photo, plenty of darker forest space toward bottom left to overlay white UI typography later. No typography, no logos, no graphics or lines superimposed.
