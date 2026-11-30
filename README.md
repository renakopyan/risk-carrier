# RiskCarrier

Учебное приложение на Angular с REST API на Go. Владелец груза входит в систему, размещает груз, сравнивает отклики перевозчиков и сохраняет выбор.

## Запуск

Из корня Angular-проекта перейдите в каталог Go-проекта и запустите сервер в первом терминале. Требуются Go 1.25 или новее и Docker Compose.

```sh
cd ../../go/risk-carrier
docker compose up -d --wait postgres
go run .
```

Во втором терминале запустите Angular из корня проекта.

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
- Сервер хранит грузы и выбор перевозчика в PostgreSQL. Данные сохраняются после перезапуска. При первом открытии списка или карточки Angular переносит ранее созданные грузы из браузерного хранилища того же адреса. Повторный перенос пропускает уже импортированные записи, включая удалённые.

## Структура приложения

- В `src/app/modules/auth/pages/login` находится экран входа, в `services` — сервис сессии, а в `guards` — проверки доступа.
- В `src/app/modules/shipments/pages` находятся список грузов, форма размещения и экран откликов. Маршруты раздела объявлены в `shipments.routes.ts`.
- В `src/app/modules/shipments/components` находятся карточки груза и отклика. Страница откликов получает событие выбора от карточки и показывает подтверждение.
- В `src/app/modules/shipments/services` находятся `ShipmentStore` для работы с API, предварительная проверка формы и импорт из браузера.
- В `src/app/layout` находится оболочка кабинета владельца груза.
- [Документация Go-сервера](../../go/risk-carrier/README.md) описывает маршруты, форматы JSON и архитектуру лабораторной работы № 4.

## Проверки

```sh
npm run build
npm test -- --watch=false
(cd ../../go/risk-carrier && go test -race ./... && go vet ./...)
```

## Иллюстрация экрана входа

[Фотография лесной трассы](public/freight-road.webp) создана встроенным ImageGen. Запрос для генерации:

> Create an editorial photograph for the sign-in panel of a Russian road-freight logistics operations web app. Wide portrait crop 4:5. Oblique drone view of a single modern unbranded white tractor trailer heading along a clean curving two-lane asphalt highway in a vast textured deep-green pine forest. The truck is clearly defined in the lower middle right. Overcast dusk, muted pine and cold petrol teal, dark natural upper left, sophisticated cinematic editorial photography, real materials, very crisp, restrained contrast and natural colors. Edge-to-edge photo, plenty of darker forest space toward bottom left to overlay white UI typography later. No typography, no logos, no graphics or lines superimposed.
