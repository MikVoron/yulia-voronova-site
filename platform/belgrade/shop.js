(() => {
  const root = document.getElementById('belgrade-shop');
  const copy = {
    "ru": {
      "title": "Кухня Юлии Вороновой",
      "seoTitle": "Кухня Юлии Вороновой — домашние котлеты с доставкой в Белграде",
      "author": "Юлия Воронова",
      "bio": "семейный нутрициолог и автор рецептов «Умной тарелки». Уже несколько лет Юлия публикует рецепты и показывает их приготовление на YouTube, во ВКонтакте и на других площадках.",
      "catalog": "Каталог",
      "menuAndDelivery": "Меню и доставка",
      "contactKitchen": "Связаться с кухней",
      "socialNetworks": "Социальные сети",
      "offerDetails": "Подробнее →",
      "freeCityDelivery": "Бесплатная доставка по Белграду",
      "offerThrough": "До {date} включительно",
      "offerTerms": "На все заказы до {date} включительно",
      "platform": "Умная тарелка",
      "note": "Полуфабрикаты передаём замороженными, в вакуумных пакетах.",
      "photoCooked": "Готовые",
      "photoFrozen": "Замороженные",
      "enlarge": "Увеличить фото",
      "frozenProduct": "Заморозка",
      "perPack": "На упаковку",
      "packPrice": "за упаковку",
      "energy": "Калории",
      "carbs": "Углеводы",
      "beforeDiscount": "до скидки",
      "language": "Язык",
      "ingredients": "Состав",
      "nutrition": "КБЖУ",
      "nutritionCutlet": "На 1 котлету",
      "nutritionFalafel": "На 1 фалафель",
      "nutritionCalories": "Калорийность",
      "nutritionProtein": "Белки",
      "nutritionFat": "Жиры",
      "nutritionCarbs": "Углеводы",
      "nutritionFiber": "Клетчатка",
      "unitKcal": "ккал",
      "unitGram": "г",
      "cooking": "Как приготовить",
      "productDraft": "Черновик · Под заказ после публикации",
      "fulfillmentUnavailable": "Для этих товаров нет общего способа получения. Оформите их отдельно.",
      "pickupOnlyCart": "Для этой корзины доступен только самовывоз.",
      "deliveryOnlyCart": "Для этой корзины доступна только доставка.",
      "packPieces": "{count} шт.",
      "packWeight": "≈ {weight} г",
      "weight": "≈ 360 г",
      "addToCart": "В корзину",
      "contacts": "Контакты",
      "cutlets": "4 котлеты",
      "falafel": "9 штук",
      "heroProduct": "Домашние котлеты",
      "heroDelivery": "с доставкой в Белграде",
      "plantMenu": "Растительные котлеты",
      "menuTitle": "Меню",
      "city": "Белград",
      "summaryTitle": "Сумма заказа",
      "menuPrice": "Выбрать котлеты от {price}",
      "freePickup": "Бесплатный самовывоз",
      "photoView": "Фотографии в меню",
      "plated": "На тарелке",
      "packaged": "В упаковке",
      "more": "Состав, КБЖУ и приготовление",
      "deal": "Скидка {percent}% от {packs} упаковок · вкусы можно сочетать",
      "remaining": "Ещё {packs} до скидки {percent}%",
      "openCart": "Открыть корзину",
      "extraPacks": "Под заказ ещё {packs}",
      "cardDetails": "Состав и КБЖУ",
      "cardCook": "Как готовить",
      "cardFibre": "{grams} г клетчатки",
      "stockLastPack": "1 уп. в наличии, ещё — под заказ",
      "checking": "Проверяем наличие…",
      "menuRest": " из нута и чечевицы, фалафель и куриные котлеты с красной чечевицей. Всё уже сформовано и заморожено. Остаётся приготовить дома.",
      "tasteMushroom": "Шампиньоны и тонкая ореховая нотка",
      "tasteSweetPotato": "С лёгкой сладостью батата",
      "tasteRed": "Мягкий, нежный вкус",
      "tasteGreen": "Нежные чечевичные котлеты с рисом",
      "tasteFalafel": "Пряный, с карри и петрушкой",
      "tasteChicken": "Из куриного филе с паприкой и чесноком",
      "plantBased": "Растительный состав",
      "withChicken": "С курицей",
      "ingredientsBenefit": "Много\nклетчатки",
      "orderingOpen": "Приём заказов открыт",
      "orderingUnavailable": "Не удалось проверить приём заказов.",
      "oven": "В духовке",
      "panOven": "На сковороде и в духовке",
      "pan": "На сковороде",
      "pattyNote": "Растительные котлеты отличаются по консистенции от мясных и ведут себя по-другому при приготовлении.",
      "pattyVideoTitle": "Как жарить на сковороде",
      "pattyVideoExample": "На примере нутовых котлет",
      "pattyVideoError": "Не удалось загрузить видео. Закройте окно, чтобы вернуться к инструкции.",
      "patties": [
        "Разогрейте сковороду с небольшим количеством масла.",
        "Выложите замороженные котлеты и обжарьте их около 2 минут до золотистой корочки.",
        "Поэтому очень аккуратно переверните котлеты, накройте сковороду крышкой и продолжайте обжаривать ещё около 2\u00a0минут до полной готовности.",
        "Готовая котлета должна легко прокалываться вилкой или зубочисткой."
      ],
      "falafelOven": [
        "Разогрейте духовку до 190 °C, режим «верх-низ».",
        "Выложите замороженный фалафель на противень, застеленный пергаментом.",
        "Запекайте на среднем уровне духовки 30–35 минут. Через 15–20 минут переверните."
      ],
      "falafelPan": [
        "Разогрейте духовку до 190 °C, режим «верх-низ».",
        "Выложите замороженный фалафель на хорошо разогретую сухую сковороду.",
        "Обжарьте на среднем огне по 2–3 минуты с каждой стороны до румяной корочки.",
        "Переложите на противень, застеленный пергаментом, и запекайте на среднем уровне духовки 20–25 минут до полной готовности."
      ],
      "chickenOven": [
        "Разогрейте духовку до 180 °C, режим «верх-низ».",
        "Выложите замороженные котлеты на противень, застеленный пергаментом.",
        "Запекайте на среднем уровне духовки около 30–35 минут. За 3–5 минут до конца можно включить гриль для лёгкой золотистой корочки."
      ],
      "chickenPan": [
        "Разогрейте сковороду с небольшим количеством масла.",
        "Выложите замороженные котлеты и готовьте под крышкой на умеренно слабом огне по 8–10 минут с каждой стороны.",
        "Снимите крышку и при необходимости обжарьте ещё по 1–2 минуты с каждой стороны до золотистой корочки."
      ],
      "chickenTemperature": "Температура в центре готовой котлеты должна быть не ниже 74 °C.",
      "storage": "Удобно\nхранить",
      "cook": "Легко\nприготовить",
      "viewMenu": "Смотреть меню",
      "cart": "Корзина",
      "closeCart": "Закрыть",
      "stepItems": "Состав заказа",
      "stepFulfillment": "Как получить заказ?",
      "checkoutLabel": "Оформление заказа",
      "receiveLabel": "Получение",
      "contactLabel": "Контакты",
      "pickupPlace": "Сараевская улица, 36, Белград",
      "pickupTime": "Время выдачи сообщим после подтверждения заказа.",
      "freeLabel": "Бесплатно",
      "deliveryHint": "Стоимость уточним после проверки адреса.",
      "editMethod": "Изменить способ получения или адрес",
      "chooseMethod": "Выбрать способ получения",
      "goContacts": "Перейти к контактам",
      "checkoutNameHint": "Ваше имя",
      "checkoutEmailHint": "Для писем о заказе",
      "breakdown": "Расчёт суммы",
      "cartSubtotal": "Товары",
      "goodsDiscount": "Скидка {percent}%",
      "goodsTotal": "За товары",
      "withoutDelivery": "Без доставки",
      "aptShort": "кв.",
      "checkoutTotalAddressReview": "После проверки адреса",
      "cartTotal": "Итого наличными",
      "checkoutEmail": "Электронная почта",
      "stepReview": "Контакты и итог",
      "checkoutBack": "Назад",
      "checkoutMoreAddress": "Подъезд, этаж и комментарий",
      "checkoutDeliveryFee": "Доставка",
      "checkoutFeePending": "По согласованию",
      "checkoutFeeAddressReview": "Проверяем адрес",
      "cartPreview": "Предпросмотр корзины. Приём заказов пока закрыт.",
      "cartEmpty": "Пока здесь ничего нет",
      "promotionFirst": "Первая доставка — бесплатно",
      "promotionAllOrders": "Бесплатная доставка до {date} включительно",
      "allOrdersText": "На все заказы",
      "addressPrompt": "Укажите район, улицу и дом.",
      "addressReview": "Проверим адрес и свяжемся с вами до подтверждения заказа.",
      "promotionBanner": "Бесплатная доставка до {date} включительно в зонах акции",
      "promotionRepeat": "Повторная доставка — {price}",
      "promotionAddressReview": "Проверим, действует ли бесплатная доставка по вашему адресу. Если доставка платная, согласуем сумму до подтверждения заказа.",
      "mobileAddressReview": "Если доставка платная, согласуем стоимость до подтверждения заказа.",
      "deliveryToConfirm": "Доставку уточним",
      "deliveryFree": "Бесплатная доставка",
      "cartFreeDelivery": "Доставка по Белграду бесплатна",
      "cartDeliveryPending": "Стоимость доставки уточняется после получения адреса.",
      "cartDecrease": "Уменьшить количество",
      "cartIncrease": "Увеличить количество",
      "checkoutName": "Имя",
      "checkoutPhone": "Телефон",
      "checkoutAddress": "Адрес доставки",
      "checkoutArea": "Район Белграда",
      "addressSuggestions": "Подсказки адреса",
      "checkoutAreaExample": "Например, Vračar",
      "checkoutStreet": "Улица",
      "checkoutStreetExample": "Например, Krunska",
      "checkoutHouse": "Дом",
      "checkoutApartment": "Номер квартиры (если есть)",
      "checkoutAddressLine": "Улица, дом и номер квартиры (если есть)",
      "checkoutContactHandle": "Ник в мессенджере (необязательно)",
      "checkoutEntrance": "Подъезд (необязательно)",
      "checkoutFloor": "Этаж (необязательно)",
      "checkoutComment": "Комментарий (необязательно)",
      "quotePrompt": "Укажите район, улицу и дом, чтобы рассчитать доставку.",
      "quoteLoading": "Рассчитываем доставку…",
      "quoteError": "Не удалось рассчитать доставку.",
      "quoteRetry": "Повторить расчёт",
      "quoteManual": "Проверим адрес. Если доставка платная, согласуем сумму до подтверждения заказа.",
      "quoteManualReceipt": "Проверим адрес и сообщим условия доставки до подтверждения заказа.",
      "quoteManualSubmit": "Отправить заявку",
      "quoteUnavailable": "По этому адресу доставка недоступна. Выберите самовывоз.",
      "quoteChanged": "Тариф изменился. Проверьте новые условия доставки перед отправкой.",
      "deliveryZoneText": "Стоимость зависит от адреса. Проверьте её при оформлении.",
      "deliveryPromotionText": "Для некоторых адресов акция действует только на первый заказ.",
      "checkoutConsent": "Согласен на использование моих контактных данных для обработки заказа.",
      "checkoutSubmit": "Отправить заказ",
      "checkoutPreview": "Тестовое оформление. Используйте вымышленные контакты.",
      "checkoutInvalid": "Проверьте имя, email, телефон и адрес доставки.",
      "checkoutPriceChanged": "Цена изменилась. Проверьте новую сумму перед отправкой.",
      "checkoutUnavailable": "Один из товаров недоступен. Проверьте корзину.",
      "checkoutFailed": "Не удалось подтвердить отправку. Повторите попытку с теми же данными.",
      "checkoutVerificationCode": "Код из письма",
      "checkoutVerificationRequired": "Введите код, который мы отправили на ваш email, и отправьте заказ ещё раз.",
      "checkoutVerificationInvalid": "Код не подошёл. Проверьте письмо и попробуйте ещё раз.",
      "checkoutVerificationExpired": "Срок действия кода истёк. Отправьте заказ ещё раз.",
      "checkoutVerificationUnavailable": "Не удалось отправить код на email. Попробуйте через 10 минут.",
      "checkoutRateLimit": "Слишком много попыток оформления. Попробуйте немного позже.",
      "checkoutSavedTitle": "Заказ получен",
      "checkoutOrderNumber": "Ваш заказ № {number}",
      "checkoutSaved": "Сейчас проверим, всё ли есть в наличии, и сообщим вам о результате.",
      "checkoutTelegram": "Уведомления в Telegram",
      "checkoutFollowTelegram": "Следить за заказом в Telegram",
      "checkoutTelegramPending": "Уведомления в Telegram ещё не подключены",
      "checkoutTelegramStart": "В Telegram нажмите «Старт», чтобы получать обновления по заказу.",
      "checkoutTelegramEmail": "Пока обновления приходят на email.",
      "checkoutMyOrder": "Мой заказ",
      "checkoutCopyOrder": "Скопировать ссылку",
      "checkoutOrderCopied": "Ссылка скопирована.",
      "checkoutContactChannel": "Как с вами связаться?",
      "checkoutContactPhone": "Позвонить",
      "checkoutInternationalPhone": "Введите номер с кодом страны, начиная с +.",
      "stockAvailable": "В наличии",
      "stockPacks": { "one": "упаковка", "few": "упаковки", "other": "упаковок" },
      "stockPreorder": "Под заказ",
      "stockUnavailable": "Временно недоступно",
      "preorder": "Когда будет готов заказ?",
      "preorderText": "Наличие указано в меню. Если оформить предзаказ до 14:00, он обычно готов на следующий день после подтверждения.",
      "delivery": "Доставка по Белграду",
      "deliveryText": "От 5 000 RSD — бесплатно. Для заказов на меньшую сумму согласуем стоимость доставки после получения адреса.",
      "pickup": "Самовывоз",
      "pickupText": "Бесплатно. Белград, Сараевская улица, 36. Время выдачи сообщим после подтверждения заказа.",
      "fulfillment": "Доставка и самовывоз",
      "frozenCaption": "Так выглядит замороженная порция в вакуумной упаковке.",
      "frozenName": "Котлеты из нута и батата",
      "checkFee": "Как узнать стоимость доставки?",
      "feeHelp": "В корзине выберите доставку и укажите адрес. Если стоимость не появится сразу, мы проверим адрес и согласуем сумму с вами до подтверждения заказа.",
      "mapLink": "На карте",
      "copyAddress": "Скопировать адрес",
      "addressCopied": "Адрес скопирован",
      "manualCopy": "Скопируйте выделенный адрес",
      "faqOrderQuestion": "Как заказать домашние котлеты в Белграде?",
      "faqOrderAnswer": "Выберите блюда и количество упаковок в меню. В корзине укажите адрес доставки по Белграду или выберите бесплатный самовывоз по адресу Sarajevska 36. Оставьте контакты и отправьте заказ. Регистрация не нужна.",
      "faqPackQuestion": "В каком виде я получу заказ?",
      "faqPackAnswer": "Котлеты и фалафель уже сформованы, заморожены и упакованы в вакуумные пакеты. В карточке блюда можно посмотреть фото упаковки и открыть пошаговую инструкцию по приготовлению.",
      "faqMixQuestion": "Можно ли собрать набор из разных вкусов?",
      "faqMixAnswer": "Да, можно сочетать любые блюда из меню.",
      "askKitchen": "Хотите уточнить состав или спросить о доставке? Юлия ответит лично.",
      "writeYulia": "Написать Юлии",
      "faqTitle": "Частые вопросы",
      "faqVarietyQuestion": "Подойдут ли растительные котлеты тем, кто ест мясо?",
      "faqVarietyAnswer": "Да, их можно взять на пробу, чтобы разнообразить привычное меню. Например, подать нутовые котлеты с грибами на ужин с овощами или любимым гарниром.",
      "faqPlantBasedQuestion": "Какие котлеты подойдут для поста и веганского меню?",
      "faqPlantBasedAnswer": "В меню есть нутовые котлеты с грибами, котлеты из нута и батата, из красной чечевицы, из зелёной чечевицы с рисом и фалафель из красной чечевицы. В составе этих пяти позиций нет мяса, яиц и молочных продуктов. При приготовлении используем оливковое масло.",
      "faqTasteQuestion": "Какой вкус у растительных котлет?",
      "faqTasteAnswer": "У котлет из нута и батата — лёгкая сладость, у нутовых с шампиньонами — насыщенный вкус с тонкой ореховой ноткой. У чечевичных котлет мягкий, нежный вкус, а карри и петрушка делают фалафель ароматным и пряным.",
      "faqPhotosQuestion": "Фото в карточках товаров настоящие?",
      "faqPhotosAnswer": "Да. На всех карточках — настоящие фотографии наших блюд. Все фото сделаны без использования ИИ.",
      "faqCustomOrderQuestion": "Можно ли заказать блюдо, которого нет в каталоге?",
      "faqCustomOrderIntro": "Кухня пока работает в тестовом режиме, и в каталоге представлена только часть блюд. По предварительному согласованию можем приготовить блюдо",
      "faqCustomOrderRecipes": "по рецепту «Умной тарелки»",
      "faqCustomOrderDetails": ", в том числе без заморозки. Чтобы обсудить индивидуальный заказ,",
      "faqCustomOrderContact": "напишите Юле в Telegram",
      "telegram": "Написать Кухне в Telegram",
      "telegramKitchenChannel": "Подписаться на новости кухни",
      "kitchenChat": "Задать вопрос кухне",
      "kitchenChatShort": "Чат",
      "closed": "Приём заказов пока закрыт."
    },
    "sr-Latn": {
      "title": "Kuhinja Julije Voronove",
      "seoTitle": "Kuhinja Julije Voronove — domaće pljeskavice s dostavom u Beogradu",
      "author": "Julija Voronova",
      "bio": "savetnica za porodičnu ishranu i autorka recepata platforme „Umnaja tarelka“. Već nekoliko godina objavljuje recepte i prikazuje pripremu na YouTube-u, VK-u i drugim platformama.",
      "catalog": "Ponuda",
      "menuAndDelivery": "Ponuda i dostava",
      "contactKitchen": "Kontaktirajte kuhinju",
      "socialNetworks": "Društvene mreže",
      "offerDetails": "Detaljnije →",
      "freeCityDelivery": "Besplatna dostava u Beogradu",
      "offerThrough": "Poslednji dan akcije je {date}",
      "offerTerms": "Za sve porudžbine · poslednji dan akcije je {date}",
      "platform": "Umnaja tarelka",
      "note": "Proizvodi se isporučuju zamrznuti, u vakuumskim kesama.",
      "photoCooked": "Pripremljeno",
      "photoFrozen": "Zamrznuto",
      "enlarge": "Uvećaj sliku",
      "frozenProduct": "Zamrznuto",
      "perPack": "Po pakovanju",
      "packPrice": "po pakovanju",
      "energy": "Kalorije",
      "carbs": "UH",
      "beforeDiscount": "pre popusta",
      "language": "Jezik",
      "ingredients": "Sastojci",
      "nutrition": "Nutritivne vrednosti",
      "nutritionCutlet": "Po jednoj pljeskavici",
      "nutritionFalafel": "Po jednom falafelu",
      "nutritionCalories": "Energetska vrednost",
      "nutritionProtein": "Proteini",
      "nutritionFat": "Masti",
      "nutritionCarbs": "Ugljeni hidrati",
      "nutritionFiber": "Vlakna",
      "unitKcal": "kcal",
      "unitGram": "g",
      "cooking": "Kako pripremiti",
      "productDraft": "Nacrt · Po porudžbini nakon objave",
      "fulfillmentUnavailable": "Ovi proizvodi nemaju zajednički način preuzimanja. Poručite ih odvojeno.",
      "pickupOnlyCart": "Za ovu korpu dostupno je samo lično preuzimanje.",
      "deliveryOnlyCart": "Za ovu korpu dostupna je samo dostava.",
      "packPieces": "{count} kom.",
      "packWeight": "≈ {weight} g",
      "weight": "≈ 360 g",
      "addToCart": "U korpu",
      "contacts": "Kontakt",
      "cutlets": "4 pljeskavice",
      "falafel": "9 komada",
      "heroProduct": "Domaće pljeskavice",
      "heroDelivery": "s dostavom u Beogradu",
      "plantMenu": "Biljne pljeskavice",
      "menuTitle": "Meni",
      "city": "Beograd",
      "summaryTitle": "Iznos porudžbine",
      "menuPrice": "Izaberite od {price}",
      "freePickup": "Besplatno preuzimanje",
      "photoView": "Prikaz fotografija",
      "plated": "Na tanjiru",
      "packaged": "U pakovanju",
      "more": "Sastav, nutritivne vrednosti i priprema",
      "deal": "{percent}% popusta od {packs} pakovanja · kombinujte ukuse",
      "remaining": "Za {percent}% popusta još {packs}",
      "openCart": "Otvori korpu",
      "extraPacks": "Još po porudžbini · {packs}",
      "cardDetails": "Sastav i kalorije",
      "cardCook": "Priprema",
      "cardFibre": "{grams} g vlakana",
      "stockLastPack": "1 pak. na stanju, više po porudžbini",
      "checking": "Proveravamo dostupnost…",
      "menuRest": " od leblebija i sočiva, falafel i pileće pljeskavice s crvenim sočivom. Sve je već oblikovano i zamrznuto. Samo ih pripremite kod kuće.",
      "tasteMushroom": "Šampinjoni i blaga orašasta nota",
      "tasteSweetPotato": "Blaga slatkoća batata",
      "tasteRed": "Blag, nežan ukus",
      "tasteGreen": "Nežne pljeskavice od sočiva i pirinča",
      "tasteFalafel": "Aromatičan, sa karijem i peršunom",
      "tasteChicken": "Od pilećeg filea sa paprikom i belim lukom",
      "plantBased": "Biljni sastav",
      "withChicken": "Sa piletinom",
      "ingredientsBenefit": "Bogato\nvlaknima",
      "orderingOpen": "Poručivanje je otvoreno",
      "orderingUnavailable": "Status poručivanja trenutno nije dostupan.",
      "oven": "U rerni",
      "panOven": "U tiganju i rerni",
      "pan": "U tiganju",
      "pattyNote": "Biljne pljeskavice imaju drugačiju teksturu od mesnih i drugačije se ponašaju tokom prženja.",
      "pattyVideoTitle": "Kako pržiti u tiganju",
      "pattyVideoExample": "Na primeru pljeskavica od leblebija",
      "pattyVideoError": "Video nije moguće učitati. Zatvorite prozor da biste se vratili na uputstvo.",
      "patties": [
        "Zagrejte tiganj s malo ulja.",
        "Stavite zamrznute pljeskavice i pržite oko 2 minuta dok ne porumene.",
        "Zato veoma pažljivo okrenite pljeskavice, poklopite tiganj i pržite još oko 2 minuta dok ne budu potpuno pečene.",
        "Viljuška ili čačkalica treba lako da prođe kroz pečenu pljeskavicu."
      ],
      "falafelOven": [
        "Zagrejte rernu na 190 °C uz gornji i donji grejač.",
        "Rasporedite zamrznuti falafel po plehu obloženom papirom za pečenje.",
        "Pecite na srednjoj rešetki 30–35 minuta. Okrenite nakon 15–20 minuta."
      ],
      "falafelPan": [
        "Zagrejte rernu na 190 °C uz gornji i donji grejač.",
        "Stavite zamrznuti falafel u dobro zagrejan suv tiganj.",
        "Pržite na srednjoj temperaturi po 2–3 minuta sa svake strane dok ne porumeni.",
        "Prebacite na pleh obložen papirom za pečenje i pecite na srednjoj rešetki 20–25 minuta dok falafel ne bude potpuno pečen."
      ],
      "chickenOven": [
        "Zagrejte rernu na 180 °C uz gornji i donji grejač.",
        "Stavite zamrznute pljeskavice na pleh obložen papirom za pečenje.",
        "Pecite na srednjoj rešetki oko 30–35 minuta. Poslednjih 3–5 minuta možete uključiti gril da blago porumene."
      ],
      "chickenPan": [
        "Zagrejte tiganj s malo ulja.",
        "Stavite zamrznute pljeskavice i pecite poklopljene na umereno slaboj temperaturi po 8–10 minuta sa svake strane.",
        "Skinite poklopac i po potrebi pržite još po 1–2 minuta sa svake strane dok ne porumene."
      ],
      "chickenTemperature": "Temperatura u sredini pečene pljeskavice mora da dostigne najmanje 74 °C.",
      "storage": "Lako se\nčuvaju",
      "cook": "Lako se\npripremaju",
      "viewMenu": "Pogledajte ponudu",
      "cart": "Korpa",
      "closeCart": "Zatvori",
      "stepItems": "Sadržaj porudžbine",
      "stepFulfillment": "Kako preuzimate porudžbinu?",
      "checkoutLabel": "Poručivanje",
      "receiveLabel": "Preuzimanje",
      "contactLabel": "Kontakt",
      "pickupPlace": "Sarajevska 36, Beograd",
      "pickupTime": "Vreme preuzimanja javićemo nakon potvrde porudžbine.",
      "freeLabel": "Besplatno",
      "deliveryHint": "Cenu ćemo odrediti nakon provere adrese.",
      "editMethod": "Promeni način preuzimanja ili adresu",
      "chooseMethod": "Izaberi način preuzimanja",
      "goContacts": "Unesi kontakt podatke",
      "checkoutNameHint": "Vaše ime",
      "checkoutEmailHint": "Za obaveštenja o porudžbini",
      "breakdown": "Pregled iznosa",
      "cartSubtotal": "Proizvodi",
      "goodsDiscount": "Popust {percent}%",
      "goodsTotal": "Za proizvode",
      "withoutDelivery": "Bez dostave",
      "aptShort": "stan",
      "checkoutTotalAddressReview": "Posle provere adrese",
      "cartTotal": "Ukupno u gotovini",
      "checkoutEmail": "E-mail",
      "stepReview": "Kontakt i ukupan iznos",
      "checkoutBack": "Nazad",
      "checkoutMoreAddress": "Ulaz, sprat i napomena",
      "checkoutDeliveryFee": "Dostava",
      "checkoutFeePending": "Po dogovoru",
      "checkoutFeeAddressReview": "Proveravamo adresu",
      "cartPreview": "Pregled korpe. Poručivanje još nije dostupno.",
      "cartEmpty": "Ovde još nema ničega",
      "promotionFirst": "Prva dostava je besplatna",
      "promotionAllOrders": "Besplatna dostava zaključno sa {date}",
      "allOrdersText": "Za sve porudžbine",
      "addressPrompt": "Unesite deo grada, ulicu i kućni broj.",
      "addressReview": "Proverićemo adresu i javiti vam se pre potvrde porudžbine.",
      "promotionBanner": "Besplatna dostava u zonama akcije zaključno sa {date}",
      "promotionRepeat": "Ponovna dostava — {price}",
      "promotionAddressReview": "Proverićemo da li je dostava na vašu adresu besplatna. Ako se naplaćuje, dogovorićemo cenu pre potvrde porudžbine.",
      "mobileAddressReview": "Ako se dostava naplaćuje, dogovorićemo cenu pre potvrde porudžbine.",
      "deliveryToConfirm": "Cena dostave naknadno",
      "deliveryFree": "Besplatna dostava",
      "cartFreeDelivery": "Besplatna dostava u Beogradu",
      "cartDeliveryPending": "Cenu dostave potvrđujemo nakon što dobijemo adresu.",
      "cartDecrease": "Smanji količinu",
      "cartIncrease": "Povećaj količinu",
      "checkoutName": "Ime",
      "checkoutPhone": "Telefon",
      "checkoutAddress": "Adresa za dostavu",
      "checkoutArea": "Deo Beograda",
      "addressSuggestions": "Predlozi adresa",
      "checkoutAreaExample": "Na primer, Vračar",
      "checkoutStreet": "Ulica",
      "checkoutStreetExample": "Na primer, Krunska",
      "checkoutHouse": "Kućni broj",
      "checkoutApartment": "Broj stana (ako postoji)",
      "checkoutAddressLine": "Ulica, kućni broj i broj stana (ako postoji)",
      "checkoutContactHandle": "Korisničko ime u aplikaciji (opciono)",
      "checkoutEntrance": "Ulaz (opciono)",
      "checkoutFloor": "Sprat (opciono)",
      "checkoutComment": "Napomena (opciono)",
      "quotePrompt": "Unesite deo grada, ulicu i kućni broj za obračun dostave.",
      "quoteLoading": "Obračunavamo dostavu…",
      "quoteError": "Nije moguće obračunati dostavu.",
      "quoteRetry": "Pokušajte ponovo",
      "quoteManual": "Proverićemo adresu. Ako se dostava naplaćuje, dogovorićemo cenu pre potvrde porudžbine.",
      "quoteManualReceipt": "Proverićemo adresu i javiti vam uslove dostave pre potvrde porudžbine.",
      "quoteManualSubmit": "Pošalji zahtev",
      "quoteUnavailable": "Dostava na ovu adresu nije dostupna. Izaberite lično preuzimanje.",
      "quoteChanged": "Tarifa se promenila. Proverite nove uslove dostave pre slanja.",
      "deliveryZoneText": "Cena zavisi od adrese. Proverite je prilikom poručivanja.",
      "deliveryPromotionText": "Za neke adrese akcija važi samo za prvu porudžbinu.",
      "checkoutConsent": "Saglasan sam da se moji kontakt podaci koriste za obradu porudžbine.",
      "checkoutSubmit": "Pošalji porudžbinu",
      "checkoutPreview": "Probna porudžbina. Koristite izmišljene kontakt podatke.",
      "checkoutInvalid": "Proverite ime, email, telefon i adresu za dostavu.",
      "checkoutPriceChanged": "Cena se promenila. Proverite novi iznos pre slanja.",
      "checkoutUnavailable": "Neki proizvod nije dostupan. Proverite korpu.",
      "checkoutFailed": "Slanje nije potvrđeno. Pokušajte ponovo sa istim podacima.",
      "checkoutVerificationCode": "Kod iz imejla",
      "checkoutVerificationRequired": "Unesite kod koji smo vam poslali imejlom i ponovo pošaljite porudžbinu.",
      "checkoutVerificationInvalid": "Kod nije ispravan. Proverite imejl i pokušajte ponovo.",
      "checkoutVerificationExpired": "Kod je istekao. Ponovo pošaljite porudžbinu.",
      "checkoutVerificationUnavailable": "Slanje koda nije uspelo. Pokušajte ponovo za 10 minuta.",
      "checkoutRateLimit": "Previše pokušaja slanja porudžbine. Pokušajte ponovo malo kasnije.",
      "checkoutSavedTitle": "Porudžbina je primljena",
      "checkoutOrderNumber": "Vaša porudžbina br. {number}",
      "checkoutSaved": "Sada ćemo proveriti da li je sve na stanju i javiti vam.",
      "checkoutTelegram": "Obaveštenja na Telegramu",
      "checkoutFollowTelegram": "Prati porudžbinu na Telegramu",
      "checkoutTelegramPending": "Obaveštenja na Telegramu još nisu uključena",
      "checkoutTelegramStart": "U Telegramu pritisnite „Start” da biste dobijali novosti o porudžbini.",
      "checkoutTelegramEmail": "Za sada obaveštenja stižu na imejl.",
      "checkoutMyOrder": "Moja porudžbina",
      "checkoutCopyOrder": "Kopiraj link",
      "checkoutOrderCopied": "Link je kopiran.",
      "checkoutContactChannel": "Kako da vas kontaktiramo?",
      "checkoutContactPhone": "Telefonski poziv",
      "checkoutInternationalPhone": "Unesite broj sa pozivnim brojem zemlje, počevši znakom +.",
      "stockAvailable": "Na stanju",
      "stockPacks": { "one": "pakovanje", "few": "pakovanja", "other": "pakovanja" },
      "stockPreorder": "Po porudžbini",
      "stockUnavailable": "Trenutno nedostupno",
      "preorder": "Kada će porudžbina biti spremna?",
      "preorderText": "Dostupnost je označena u ponudi. Ako naručite do 14 časova, jela po porudžbini obično su spremna narednog dana nakon potvrde.",
      "delivery": "Dostava u Beogradu",
      "deliveryText": "Besplatno za porudžbine od 5.000 RSD. Za manje porudžbine dogovaramo cenu dostave nakon što dobijemo adresu.",
      "pickup": "Lično preuzimanje",
      "pickupText": "Besplatno. Beograd, Sarajevska 36. Vreme preuzimanja javićemo nakon potvrde porudžbine.",
      "fulfillment": "Dostava i preuzimanje",
      "frozenCaption": "Ovako izgleda zamrznuta porcija u vakuumskom pakovanju.",
      "frozenName": "Pljeskavice od leblebija i batata",
      "checkFee": "Kako da proverim cenu dostave?",
      "feeHelp": "U korpi izaberite dostavu i unesite adresu. Ako se cena ne prikaže odmah, proverićemo adresu i dogovoriti cenu sa vama pre potvrde porudžbine.",
      "mapLink": "Na mapi",
      "copyAddress": "Kopiraj adresu",
      "addressCopied": "Adresa je kopirana",
      "manualCopy": "Kopirajte označenu adresu",
      "faqOrderQuestion": "Kako da naručim domaće pljeskavice u Beogradu?",
      "faqOrderAnswer": "Izaberite jela i broj pakovanja. U korpi unesite adresu za dostavu u Beogradu ili odaberite besplatno lično preuzimanje u Sarajevskoj 36. Ostavite podatke za kontakt i pošaljite porudžbinu. Registracija nije potrebna.",
      "faqPackQuestion": "Kako su proizvodi upakovani?",
      "faqPackAnswer": "Pljeskavice i falafel su već oblikovani, zamrznuti i vakuumski upakovani. Uz svako jelo možete pogledati fotografiju pakovanja i detaljno uputstvo za pripremu.",
      "faqMixQuestion": "Mogu li da kombinujem različite ukuse?",
      "faqMixAnswer": "Da, možete kombinovati sva jela iz ponude.",
      "askKitchen": "Imate pitanja o sastojcima ili dostavi? Julija će vam lično odgovoriti.",
      "writeYulia": "Pišite Juliji",
      "faqTitle": "Česta pitanja",
      "faqVarietyQuestion": "Da li su biljne pljeskavice za one koji jedu meso?",
      "faqVarietyAnswer": "Da, možete ih probati da biste uneli malo raznovrsnosti u svakodnevni jelovnik. Recimo, poslužite pljeskavice od leblebija i šampinjona za večeru uz povrće ili omiljeni prilog.",
      "faqPlantBasedQuestion": "Koje pljeskavice su posne i pogodne za vegansku ishranu?",
      "faqPlantBasedAnswer": "U ponudi su pljeskavice od leblebija i šampinjona, od leblebija i batata, od crvenog sočiva, od zelenog sočiva i pirinča, kao i falafel od crvenog sočiva. Ovih pet proizvoda ne sadrži meso, jaja ni mlečne proizvode. Za pripremu koristimo maslinovo ulje.",
      "faqTasteQuestion": "Kakav ukus imaju biljne pljeskavice?",
      "faqTasteAnswer": "Pljeskavice od leblebija i batata blago su slatke, a one od leblebija i šampinjona imaju pun ukus s blagom orašastom notom. Pljeskavice od sočiva imaju blag i nežan ukus, a falafel je aromatičan i začinjen karijem i peršunom.",
      "faqPhotosQuestion": "Da li su fotografije proizvoda stvarne?",
      "faqPhotosAnswer": "Da. Sve fotografije proizvoda prikazuju naša stvarna jela i snimljene su bez upotrebe veštačke inteligencije.",
      "faqCustomOrderQuestion": "Mogu li da naručim jelo koje nije u katalogu?",
      "faqCustomOrderIntro": "Kuhinja je još u probnom radu i u katalogu je samo deo ponude. Po prethodnom dogovoru možemo da pripremimo jelo",
      "faqCustomOrderRecipes": "po receptu sa platforme „Umnaja tarelka“",
      "faqCustomOrderDetails": ", i bez zamrzavanja. Ako želite da se dogovorimo o posebnoj porudžbini,",
      "faqCustomOrderContact": "pišite Juliji na Telegramu",
      "telegram": "Pišite kuhinji na Telegramu",
      "telegramKitchenChannel": "Pratite novosti iz kuhinje",
      "kitchenChat": "Postavite pitanje kuhinji",
      "kitchenChatShort": "Čet",
      "closed": "Poručivanje još nije dostupno."
    },
    "en": {
      "title": "Yulia Voronova’s Kitchen",
      "seoTitle": "Yulia Voronova’s Kitchen — homemade patties with delivery in Belgrade",
      "author": "Yulia Voronova",
      "bio": "family nutritionist and SmartPlate recipe author. Yulia has been sharing recipes and showing how to prepare them on YouTube, VK and other platforms for several years.",
      "catalog": "Products",
      "menuAndDelivery": "Menu and delivery",
      "contactKitchen": "Contact the kitchen",
      "socialNetworks": "Social media",
      "offerDetails": "Details →",
      "freeCityDelivery": "Free delivery in Belgrade",
      "offerThrough": "Through {date}",
      "offerTerms": "On all orders through {date}",
      "platform": "SmartPlate",
      "note": "Products are supplied frozen in vacuum-sealed bags.",
      "photoCooked": "Cooked",
      "photoFrozen": "Frozen",
      "enlarge": "Enlarge photo",
      "frozenProduct": "Frozen",
      "perPack": "Per pack",
      "packPrice": "per pack",
      "energy": "Calories",
      "carbs": "Carbs",
      "beforeDiscount": "before discount",
      "language": "Language",
      "ingredients": "Ingredients",
      "nutrition": "Nutrition",
      "nutritionCutlet": "Per patty",
      "nutritionFalafel": "Per falafel",
      "nutritionCalories": "Calories",
      "nutritionProtein": "Protein",
      "nutritionFat": "Fat",
      "nutritionCarbs": "Carbohydrates",
      "nutritionFiber": "Fibre",
      "unitKcal": "kcal",
      "unitGram": "g",
      "cooking": "How to cook",
      "weight": "≈ 360 g",
      "addToCart": "Add to cart",
      "contacts": "Contact",
      "cutlets": "4 patties",
      "falafel": "9 pieces",
      "heroProduct": "Homemade patties",
      "heroDelivery": "with delivery in Belgrade",
      "plantMenu": "Plant-based patties",
      "menuTitle": "Menu",
      "city": "Belgrade",
      "summaryTitle": "Order summary",
      "menuPrice": "Choose from {price}",
      "freePickup": "Free pickup",
      "photoView": "Menu photos",
      "plated": "On the plate",
      "packaged": "In the pack",
      "more": "Ingredients, nutrition and cooking",
      "deal": "{percent}% off {packs}+ packs · mix and match flavours",
      "remaining": "For {percent}% off, add {packs}",
      "openCart": "Open cart",
      "extraPacks": "Made to order · {packs}",
      "cardDetails": "Ingredients & nutrition",
      "cardCook": "Cooking",
      "cardFibre": "{grams} g fibre",
      "stockLastPack": "1 pack in stock, more made to order",
      "checking": "Checking availability…",
      "menuRest": " made with chickpeas or lentils, falafel, and chicken patties with red lentils. Everything is shaped and frozen, ready to cook at home.",
      "tasteMushroom": "Mushrooms with a subtle nutty flavour",
      "tasteSweetPotato": "A touch of sweetness from sweet potato",
      "tasteRed": "Mild and delicate",
      "tasteGreen": "Tender lentil patties with rice",
      "tasteFalafel": "Fragrant curry and parsley",
      "tasteChicken": "Chicken breast with paprika and garlic",
      "plantBased": "Plant-based",
      "withChicken": "With chicken",
      "ingredientsBenefit": "High in\nfibre",
      "orderingOpen": "Ordering is open",
      "orderingUnavailable": "Ordering status is currently unavailable.",
      "oven": "In the oven",
      "panOven": "In a pan and oven",
      "pan": "In a frying pan",
      "pattyNote": "Plant-based patties have a different texture from meat patties and behave differently as they cook.",
      "pattyVideoTitle": "How to pan-fry patties",
      "pattyVideoExample": "Shown with chickpea patties",
      "pattyVideoError": "The video could not be loaded. Close this window to return to the instructions.",
      "patties": [
        "Heat a frying pan with a little oil.",
        "Add the frozen patties and fry for about 2 minutes until golden.",
        "So turn the patties over very carefully, cover the pan and cook for about 2 more minutes until cooked through.",
        "A fork or toothpick should slide easily into a cooked patty."
      ],
      "falafelOven": [
        "Preheat the oven to 190 °C using top and bottom heat.",
        "Place the frozen falafel on a baking tray lined with parchment paper.",
        "Bake on the middle rack for 30–35 minutes. Turn the falafel after 15–20 minutes."
      ],
      "falafelPan": [
        "Preheat the oven to 190 °C using top and bottom heat.",
        "Place the frozen falafel in a well-heated dry frying pan.",
        "Fry over medium heat for 2–3 minutes per side until golden.",
        "Transfer to a baking tray lined with parchment paper and bake on the middle rack for 20–25 minutes until cooked through."
      ],
      "chickenOven": [
        "Preheat the oven to 180 °C using top and bottom heat.",
        "Place the frozen patties on a baking tray lined with parchment paper.",
        "Bake on the middle rack for about 30–35 minutes. You can switch on the grill for the last 3–5 minutes to lightly brown the patties."
      ],
      "chickenPan": [
        "Heat a frying pan with a little oil.",
        "Add the frozen patties, cover the pan and cook over moderately low heat for 8–10 minutes per side.",
        "Remove the lid and fry for another 1–2 minutes per side if needed to brown the patties."
      ],
      "chickenTemperature": "The centre of each patty should reach at least 74 °C.",
      "storage": "Easy to\nstore",
      "cook": "Easy to\ncook",
      "viewMenu": "View menu",
      "cart": "Cart",
      "closeCart": "Close",
      "stepItems": "Order items",
      "stepFulfillment": "How would you like your order?",
      "checkoutLabel": "Checkout",
      "receiveLabel": "Delivery",
      "contactLabel": "Contact",
      "pickupPlace": "Sarajevska 36, Belgrade",
      "pickupTime": "We’ll share the pickup time after confirming your order.",
      "freeLabel": "Free",
      "deliveryHint": "We’ll check your address to confirm the delivery fee.",
      "editMethod": "Change delivery method or address",
      "chooseMethod": "Choose delivery or pickup",
      "goContacts": "Continue to contact details",
      "checkoutNameHint": "Your name",
      "checkoutEmailHint": "For order updates",
      "breakdown": "Price breakdown",
      "cartSubtotal": "Items",
      "goodsDiscount": "Discount {percent}%",
      "goodsTotal": "Items total",
      "withoutDelivery": "Excl. delivery",
      "aptShort": "apt.",
      "checkoutTotalAddressReview": "After address check",
      "cartTotal": "Cash total",
      "checkoutEmail": "Email",
      "stepReview": "Contact details and total",
      "checkoutBack": "Back",
      "checkoutMoreAddress": "Entrance, floor and delivery notes",
      "checkoutDeliveryFee": "Delivery",
      "checkoutFeePending": "To be agreed",
      "checkoutFeeAddressReview": "Checking address",
      "cartPreview": "Cart preview. Ordering is not open yet.",
      "cartEmpty": "There’s nothing here yet",
      "promotionFirst": "First delivery is free",
      "promotionAllOrders": "Free delivery through {date}",
      "allOrdersText": "On all orders",
      "addressPrompt": "Enter the district, street and house number.",
      "addressReview": "We’ll check the address and contact you before confirming your order.",
      "promotionBanner": "Free delivery in eligible zones through {date}",
      "promotionRepeat": "Repeat delivery — {price}",
      "promotionAddressReview": "We’ll check whether delivery to your address is free. If there’s a fee, we’ll agree it with you before confirming your order.",
      "mobileAddressReview": "If there’s a delivery fee, we’ll agree it with you before confirming your order.",
      "deliveryToConfirm": "Delivery fee pending",
      "deliveryFree": "Free delivery",
      "cartFreeDelivery": "Free delivery in Belgrade",
      "cartDeliveryPending": "We’ll confirm the delivery fee once we have your address.",
      "cartDecrease": "Decrease quantity",
      "cartIncrease": "Increase quantity",
      "checkoutName": "Name",
      "checkoutPhone": "Phone",
      "checkoutAddress": "Delivery address",
      "checkoutArea": "Belgrade district",
      "addressSuggestions": "Address suggestions",
      "checkoutAreaExample": "For example, Vračar",
      "checkoutStreet": "Street",
      "checkoutStreetExample": "For example, Krunska",
      "checkoutHouse": "House number",
      "checkoutApartment": "Apartment number (if applicable)",
      "checkoutAddressLine": "Street, house number and apartment number (if applicable)",
      "checkoutContactHandle": "Messaging username (optional)",
      "checkoutEntrance": "Entrance (optional)",
      "checkoutFloor": "Floor (optional)",
      "checkoutComment": "Delivery note (optional)",
      "quotePrompt": "Enter the district, street and house number to calculate delivery.",
      "quoteLoading": "Calculating delivery…",
      "quoteError": "We couldn’t calculate delivery.",
      "quoteRetry": "Try again",
      "quoteManual": "We’ll check your address. If there’s a delivery fee, we’ll agree it with you before confirming your order.",
      "quoteManualReceipt": "We’ll check your address and let you know the delivery terms before confirming your order.",
      "quoteManualSubmit": "Submit request",
      "quoteUnavailable": "Delivery to this address is unavailable. Please choose pickup.",
      "quoteChanged": "The delivery rate has changed. Review the new terms before submitting.",
      "deliveryZoneText": "The fee depends on your address. Check it at checkout.",
      "deliveryPromotionText": "At some addresses the offer applies only to the first order.",
      "checkoutConsent": "I agree to the use of my contact details to process my order.",
      "checkoutSubmit": "Submit order",
      "checkoutPreview": "Test checkout. Use fictional contact details.",
      "checkoutInvalid": "Check your name, email, phone and delivery address.",
      "checkoutPriceChanged": "A price changed. Check the new amount before submitting.",
      "checkoutUnavailable": "An item is unavailable. Check your cart.",
      "checkoutFailed": "Submission could not be confirmed. Please retry with the same details.",
      "checkoutVerificationCode": "Code from your email",
      "checkoutVerificationRequired": "Enter the code we emailed you and submit your order again.",
      "checkoutVerificationInvalid": "That code didn't match. Check your email and try again.",
      "checkoutVerificationExpired": "The code has expired. Submit your order again.",
      "checkoutVerificationUnavailable": "We couldn't email you a code. Try again in 10 minutes.",
      "checkoutRateLimit": "Too many order attempts. Please try again shortly.",
      "checkoutSavedTitle": "Order received",
      "checkoutOrderNumber": "Your order #{number}",
      "checkoutSaved": "We’ll check whether everything is in stock and let you know.",
      "checkoutTelegram": "Telegram updates",
      "checkoutFollowTelegram": "Track your order on Telegram",
      "checkoutTelegramPending": "Telegram notifications are not yet enabled",
      "checkoutTelegramStart": "In Telegram, tap Start to receive updates about your order.",
      "checkoutTelegramEmail": "For now, updates will arrive by email.",
      "checkoutMyOrder": "My order",
      "checkoutCopyOrder": "Copy link",
      "checkoutOrderCopied": "Link copied.",
      "checkoutContactChannel": "How should we contact you?",
      "checkoutContactPhone": "Phone call",
      "checkoutInternationalPhone": "Enter a phone number with its country code, starting with +.",
      "productDraft": "Draft · Made to order after publication",
      "fulfillmentUnavailable": "These items have no delivery or pickup option in common. Order them separately.",
      "pickupOnlyCart": "Only pickup is available for this cart.",
      "deliveryOnlyCart": "Only delivery is available for this cart.",
      "packPieces": "{count} pcs",
      "packWeight": "≈ {weight} g",
      "stockAvailable": "In stock",
      "stockPacks": { "one": "pack", "other": "packs" },
      "stockPreorder": "Made to order",
      "stockUnavailable": "Temporarily unavailable",
      "preorder": "When will my order be ready?",
      "preorderText": "Availability is shown on the menu. Preorders placed by 2 pm are usually ready the day after confirmation.",
      "delivery": "Belgrade delivery",
      "deliveryText": "Free delivery on orders of 5,000 RSD or more. For smaller orders, we’ll agree the delivery fee once we have your address.",
      "pickup": "Pickup",
      "pickupText": "Free pickup at Sarajevska 36, Belgrade. We’ll share the pickup time after confirming your order.",
      "fulfillment": "Delivery and pickup",
      "frozenCaption": "This is what a frozen, vacuum-packed portion looks like.",
      "frozenName": "Chickpea and sweet potato patties",
      "checkFee": "How do I check the delivery fee?",
      "feeHelp": "Select delivery in your cart and enter your address. If the fee isn’t shown right away, we’ll check your address and agree on the fee with you before confirming the order.",
      "mapLink": "View map",
      "copyAddress": "Copy address",
      "addressCopied": "Address copied",
      "manualCopy": "Copy the selected address",
      "faqOrderQuestion": "How do I order homemade patties in Belgrade?",
      "faqOrderAnswer": "Choose your dishes and the number of packs. In the cart, enter your delivery address in Belgrade or select free pickup at Sarajevska 36. Enter your contact details and submit your order. No account is required.",
      "faqPackQuestion": "How is my order packed?",
      "faqPackAnswer": "The patties and falafel are already shaped, frozen and vacuum-packed. Open a dish to see a photo of the package and step-by-step cooking instructions.",
      "faqMixQuestion": "Can I mix and match flavours?",
      "faqMixAnswer": "Yes, you can combine any dishes on the menu.",
      "askKitchen": "Questions about ingredients or delivery? Yulia will reply personally.",
      "writeYulia": "Message Yulia",
      "faqTitle": "Frequently asked questions",
      "faqVarietyQuestion": "Are plant-based patties a good choice if I eat meat?",
      "faqVarietyAnswer": "Yes, they’re an easy way to add variety to your usual meals. Try serving chickpea and mushroom patties for dinner with vegetables or your favourite side.",
      "faqPlantBasedQuestion": "Which patties are suitable for vegan meals or fasting?",
      "faqPlantBasedAnswer": "We make chickpea and mushroom patties, chickpea and sweet potato patties, red lentil patties, green lentil and rice patties, and red lentil falafel. These five items contain no meat, eggs or dairy. We use olive oil in their preparation.",
      "faqTasteQuestion": "What do plant-based patties taste like?",
      "faqTasteAnswer": "The chickpea and sweet potato patties are slightly sweet, while the chickpea and mushroom patties have a rich flavour with a subtle nutty note. The lentil patties have a mild, delicate flavour, and curry and parsley make the falafel fragrant and spiced.",
      "faqPhotosQuestion": "Are the product photos real?",
      "faqPhotosAnswer": "Yes. All product photos show our actual dishes and were taken without using AI.",
      "faqCustomOrderQuestion": "Can I order a dish that isn’t in the catalog?",
      "faqCustomOrderIntro": "The kitchen is still in its trial phase, so the catalog shows only some of the dishes we can make. By prior arrangement, we can prepare dishes from",
      "faqCustomOrderRecipes": "SmartPlate recipes",
      "faqCustomOrderDetails": ", with unfrozen options available as well. To discuss a custom order,",
      "faqCustomOrderContact": "message Yulia on Telegram",
      "telegram": "Message the kitchen on Telegram",
      "telegramKitchenChannel": "Subscribe to kitchen updates",
      "kitchenChat": "Ask the kitchen a question",
      "kitchenChatShort": "Chat",
      "closed": "Ordering is not open yet."
    }
  };
  const products = [
    {
      "pack": "cutlets",
      "ru": [
        "Нутовые котлеты с грибами",
        "Нут, морковь, репчатый лук, шампиньоны, овсяная мука, сушёный укроп, куркума, соль, рафинированное оливковое масло."
      ],
      "sr-Latn": [
        "Pljeskavice od leblebija i šampinjona",
        "Leblebije, šargarepa, crni luk, šampinjoni, ovseno brašno, sušena mirođija, kurkuma, so, rafinisano maslinovo ulje."
      ],
      "en": [
        "Chickpea and mushroom patties",
        "Chickpeas, carrots, onion, button mushrooms, oat flour, dried dill, turmeric, salt, refined olive oil."
      ]
    },
    {
      "pack": "cutlets",
      "ru": [
        "Котлеты из нута и батата",
        "Батат, нут, репчатый лук, чеснок, овсяная мука, копчёная паприка, куркума, кориандр, соль, рафинированное оливковое масло."
      ],
      "sr-Latn": [
        "Pljeskavice od leblebija i batata",
        "Batat, leblebije, crni luk, beli luk, ovseno brašno, dimljena paprika, kurkuma, korijander, so, rafinisano maslinovo ulje."
      ],
      "en": [
        "Chickpea and sweet potato patties",
        "Sweet potatoes, chickpeas, onion, garlic, oat flour, smoked paprika, turmeric, coriander, salt, refined olive oil."
      ]
    },
    {
      "pack": "cutlets",
      "ru": [
        "Котлеты из красной чечевицы",
        "Красная чечевица, репчатый лук, морковь, овсяная мука, паприка, куркума, кориандр, соль, рафинированное оливковое масло."
      ],
      "sr-Latn": [
        "Pljeskavice od crvenog sočiva",
        "Crveno sočivo, crni luk, šargarepa, ovseno brašno, paprika, kurkuma, korijander, so, rafinisano maslinovo ulje."
      ],
      "en": [
        "Red lentil patties",
        "Red lentils, onion, carrots, oat flour, paprika, turmeric, coriander, salt, refined olive oil."
      ]
    },
    {
      "pack": "cutlets",
      "ru": [
        "Котлеты из зелёной чечевицы с рисом",
        "Зелёная чечевица, рис басмати, кабачок, репчатый лук, чеснок, паприка, мускатный орех, соль, рафинированное оливковое масло."
      ],
      "sr-Latn": [
        "Pljeskavice od zelenog sočiva i pirinča",
        "Zeleno sočivo, basmati pirinač, tikvica, crni luk, beli luk, paprika, muskatni oraščić, so, rafinisano maslinovo ulje."
      ],
      "en": [
        "Green lentil and rice patties",
        "Green lentils, basmati rice, zucchini, onion, garlic, paprika, nutmeg, salt, refined olive oil."
      ]
    },
    {
      "pack": "falafel",
      "ru": [
        "Фалафель из красной чечевицы",
        "Красная чечевица, репчатый лук, чеснок, сушёная петрушка, соль, карри, овсяная мука, рафинированное оливковое масло."
      ],
      "sr-Latn": [
        "Falafel od crvenog sočiva",
        "Crveno sočivo, crni luk, beli luk, sušeni peršun, so, kari, ovseno brašno, rafinisano maslinovo ulje."
      ],
      "en": [
        "Red lentil falafel",
        "Red lentils, onion, garlic, dried parsley, salt, curry powder, oat flour, refined olive oil."
      ]
    },
    {
      "pack": "cutlets",
      "ru": [
        "Куриные котлеты с красной чечевицей",
        "Куриное филе, красная чечевица, репчатый лук, чеснок, соль, паприка."
      ],
      "sr-Latn": [
        "Pileće pljeskavice sa crvenim sočivom",
        "Pileći file, crveno sočivo, crni luk, beli luk, so, mlevena paprika."
      ],
      "en": [
        "Chicken Patties with Red Lentils",
        "Chicken breast, red lentils, onion, garlic, salt, paprika."
      ]
    }
  ];
  const buttons = [...root.querySelectorAll('[data-language]')];
  const cards = [...root.querySelectorAll('.belgrade-product')];
  const showDrafts = root.hasAttribute('data-checkout-preview');
  const productDetails = new Map();

  const infoPanels = new Map();
  // Handle a horizontal swipe without also activating the tap target.
  function bindPhotoGestures(target, swipe, tap) {
    let start;
    let swiped = false;
    target.addEventListener('pointerdown', event => {
      if (!event.isPrimary) return;
      start = event;
      swiped = false;
      target.setPointerCapture(event.pointerId);
    });
    target.addEventListener('pointercancel', () => { start = null; });
    target.addEventListener('pointerup', event => {
      if (start?.pointerId !== event.pointerId) return;
      const dx = Math.abs(event.clientX - start.clientX);
      const dy = Math.abs(event.clientY - start.clientY);
      start = null;
      swiped = dx > 36 && dx > dy * 1.5;
      if (swiped) swipe();
    });
    target.addEventListener('click', event => {
      if (!swiped || event.detail === 0) tap();
    });
  }

  // One player for all four cards. Attach the media only on a user gesture.
  const pattyDialog = root.querySelector('#patty-video');
  if (pattyDialog?.dataset.src && typeof pattyDialog.showModal === 'function') {
    const player = pattyDialog.querySelector('video');
    const error = pattyDialog.querySelector('[role="status"]');
    const { src: mp4, webm } = pattyDialog.dataset;
    function playVideo(source) {
      player.src = source;
      // Native controls remain available if the browser blocks playback.
      player.play().catch(() => {});
    }
    pattyDialog.querySelector('button').addEventListener('click', () => pattyDialog.close());
    pattyDialog.addEventListener('close', () => {
      player.pause();
      player.removeAttribute('src');
      player.load();
    });
    player.addEventListener('error', () => {
      if (!pattyDialog.open) return;
      if (webm && player.getAttribute('src') === mp4) {
        playVideo(webm);
        return;
      }
      player.hidden = true;
      error.hidden = false;
    });
    for (const list of root.querySelectorAll('[data-cooking="patties"]')) {
      const button = root.querySelector('#patty-video-button').content.firstElementChild.cloneNode(true);
      button.addEventListener('click', () => {
        error.hidden = true;
        player.hidden = false;
        pattyDialog.showModal();
        const supportsMP4 = player.canPlayType('video/mp4; codecs="avc1.64001F, mp4a.40.2"');
        playVideo(supportsMP4 || !webm ? mp4 : webm);
      });
      list.before(button);
    }
  }

  function setupProductInfo(card) {
    const photos = card.querySelector('.belgrade-product-photos');
    const actions = card.querySelector('.belgrade-actions');
    const content = root.querySelector('#belgrade-info-template').content.cloneNode(true);
    const more = content.querySelector('.belgrade-more');
    const cook = content.querySelector('.card-cook');
    const preview = content.querySelector('.card-preview');
    const fibre = content.querySelector('.card-fibre');
    const cardPrice = content.querySelector('.card-price');
    cardPrice.prepend(actions.querySelector('.belgrade-price'));
    actions.prepend(cardPrice);
    const sheet = content.querySelector('dialog');
    const title = sheet.querySelector('h2');
    title.id = 'info-' + card.dataset.productId;
    sheet.setAttribute('aria-labelledby', title.id);
    const photoButton = document.createElement('button');
    photoButton.type = 'button';
    photoButton.setAttribute('aria-haspopup', 'dialog');
    const heading = card.querySelector('h3');
    heading.id = 'product-' + card.dataset.productId;
    photoButton.setAttribute('aria-labelledby', heading.id);
    more.setAttribute('aria-describedby', heading.id);
    cook.setAttribute('aria-describedby', heading.id);
    preview.setAttribute('aria-describedby', heading.id);
    photoButton.className = 'card-photo';
    photos.append(photoButton);
    const get = selector => sheet.querySelector(selector);
    const diet = card.querySelector('.belgrade-product-diet');
    const caption = document.createElement('div');
    caption.className = 'photo-caption';
    caption.append(diet, preview);
    photos.after(caption);
    const taste = card.querySelector('.belgrade-taste');
    const pack = card.querySelector('.belgrade-package');
    const ingredients = card.querySelector('.belgrade-ingredients').closest('details');
    const nutrition = card.querySelector('.belgrade-nutrition');
    const cooking = card.querySelector('[data-cooking]').closest('details');
    const panels = sheet.querySelectorAll('.dish-panel');
    if (cooking.querySelector('.patty-watch')) {
      sheet.addEventListener('close', () => {
        if (pattyDialog.open) pattyDialog.close();
      });
    }
    const unit = nutrition.querySelector('p');
    const unitButton = get('.dish-units button');
    unitButton.dataset.copy = unit.dataset.copy;
    unitButton.textContent = unit.textContent;
    const facts = nutrition.querySelector('dl');
    for (const [key, compact] of [['nutritionCalories', 'energy'], ['nutritionCarbs', 'carbs']]) {
      const label = facts.querySelector('[data-copy="' + key + '"]');
      label.dataset.copy = compact;
      label.textContent = copy.ru[compact];
    }
    facts.className = 'dish-facts';
    facts.setAttribute('aria-live', 'polite');
    facts.setAttribute('aria-atomic', 'true');
    const values = [...facts.querySelectorAll('dd')].map(dd => ({
      node: dd.firstChild, value: Number.parseFloat(dd.firstChild.textContent)
    }));
    // Snapshot the per-piece value before the dialog switches to per-pack totals.
    const fibreGrams = facts.querySelector('[data-copy="nutritionFiber"]').nextElementSibling.firstChild.textContent.trim();
    fibre.querySelector('span').dataset.copy = unit.dataset.copy;
    fibre.querySelector('span').textContent = unit.textContent;
    pack.after(fibre);
    get('.dish-nutrition').after(facts);
    // Keep the existing translated nodes and preparation method controls.
    for (const [i, section] of [ingredients, cooking].entries()) {
      panels[i].append(...section.querySelectorAll(':scope > :not(summary)'));
      section.remove();
    }
    nutrition.remove();
    actions.before(content);

    const photo = get('.dish-photo');
    const blur = get('.dish-blur');
    const viewer = get('.dish-viewer');
    const full = viewer.querySelector('img');
    const imagePair = photos.querySelectorAll('figure img');
    function setCardPhoto(frozen) {
      const text = copy[document.documentElement.lang];
      const thumb = preview.querySelector('img');
      const source = imagePair[frozen ? 0 : 1].src;
      if (thumb.src !== source) thumb.src = source;
      photos.classList.toggle('is-frozen', frozen);
      preview.querySelector('span').textContent = frozen ? text.plated : text.packaged;
      imagePair.forEach((image, index) => image.parentElement.setAttribute('aria-hidden', String(index !== Number(frozen))));
    }
    function flipCard() {
      setCardPhoto(!photos.classList.contains('is-frozen'));
      syncPhotoSwitch();
    }
    preview.addEventListener('click', flipCard);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function reveal(element) {
      if (!reducedMotion.matches) {
        element.animate?.([{ opacity: .4, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], 210);
      }
    }
    function choice(selector, update) {
      const controls = [...get(selector).querySelectorAll('button')];
      function select(index, animate = false) {
        controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
        update(index, animate);
      }
      controls.forEach((button, i) => button.addEventListener('click', () => select(i, true)));
      return select;
    }
    function displayPhoto(i, animate) {
      const source = imagePair[i].src;
      const text = copy[document.documentElement.lang];
      if (photo.src !== source) photo.src = source;
      photo.alt = heading.textContent + ' · ' + (i ? text.packaged : text.plated);
      photo.classList.toggle('is-frozen', i === 1);
      blur.hidden = !i;
      if (i && blur.src !== source) blur.src = source;
      if (animate) reveal(photo);
    }
    const selectView = choice('.dish-views', displayPhoto);
    const pieces = () => productDetails.get(card.dataset.productId)?.pieces ?? Number(card.dataset.pieces);
    function updateFacts(perPack, animate) {
      const multiple = perPack ? pieces() : 1;
      for (const { node, value } of values) {
        const label = String(value * multiple) + '\u00a0';
        if (node.textContent !== label) node.textContent = label;
      }
      if (animate) reveal(facts);
    }
    const selectUnit = choice('.dish-units', updateFacts);
    const selectPanel = choice('.dish-tabs', (index, animate) => {
      panels.forEach((panel, i) => { panel.hidden = i !== index; });
      if (!animate) return;
      reveal(panels[index]);
      const scroller = window.matchMedia('(max-width: 795px)').matches ? get('.dish-frame') : get('.dish-scroll');
      const bottom = get('.dish-footer').hidden ? scroller.getBoundingClientRect().bottom : get('.dish-footer').getBoundingClientRect().top;
      const gap = panels[index].getBoundingClientRect().bottom - bottom + 20;
      const space = get('.dish-tabs').getBoundingClientRect().top - scroller.getBoundingClientRect().top - 54;
      if (gap > 0 && space > 0) scroller.scrollBy({ top: Math.min(gap, space), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    });
    function zoom() {
      full.src = photo.src;
      full.alt = photo.alt;
      viewer.showModal();
    }
    get('.dish-zoom').addEventListener('click', zoom);
    photo.draggable = false;
    bindPhotoGestures(photo, () => selectView(Number(!photo.classList.contains('is-frozen')), true), zoom);
    viewer.addEventListener('click', () => viewer.close());
    get('.dish-close').addEventListener('click', () => sheet.close());

    let refreshPurchase;
    const footer = get('.dish-footer');
    const cold = get('.dish-cold');
    function syncDetails() {
      if (card.hidden) {
        if (viewer.open) viewer.close();
        if (sheet.open) sheet.close();
        return;
      }
      title.textContent = heading.textContent;
      get('.dish-taste').textContent = taste.textContent;
      const badge = diet.cloneNode(true);
      badge.className = 'dish-badge' + (diet.classList.contains('belgrade-product-diet-chicken') ? ' belgrade-product-diet-chicken' : '');
      get('.dish-diet').replaceChildren(badge);
      get('.dish-pack').replaceChildren(...pack.cloneNode(true).children, cold);
      updateFacts(unitButton.getAttribute('aria-pressed') === 'false', false);
      displayPhoto(Number(photo.classList.contains('is-frozen')), false);
      refreshPurchase?.();
    }
    function refreshCard(language) {
      fibre.querySelector('strong').textContent = copy[language].cardFibre.replace('{grams}', fibreGrams);
      setCardPhoto(photos.classList.contains('is-frozen'));
    }
    // Static products do not go through renderProduct until the language changes.
    refreshCard(document.documentElement.lang);
    infoPanels.set(card, {
      setCardPhoto,
      refreshCard,
      refresh() { if (sheet.open) syncDetails(); },
      connect(state, add) {
        const quantity = get('.dish-qty');
        const [minus, plus] = quantity.querySelectorAll('button');
        const buy = get('.dish-add');
        const price = get('.dish-buy strong');
        const stock = get('.dish-stock');
        let count = 1;
        refreshPurchase = () => {
          const { available, limit, amount, priceRsd, status, discountAt } = state();
          const text = copy[document.documentElement.lang];
          const atLimit = limit === 0;
          count = Math.max(1, Math.min(limit, count));
          quantity.hidden = !available || atLimit;
          minus.disabled = count === 1;
          plus.disabled = count >= limit;
          quantity.querySelector('b').textContent = String(count);
          const total = (priceRsd * count).toLocaleString(document.documentElement.lang) + ' RSD';
          if (price.textContent !== total) {
            price.textContent = total;
            reveal(price);
          }
          get('.dish-buy small').textContent = count >= discountAt && !atLimit && available
            ? text.beforeDiscount : count === 1 ? text.packPrice : text.goodsTotal;
          const message = [status, amount ? text.cart + ' · ' + amount : ''].filter(Boolean).join(' · ');
          if (stock.textContent !== message) stock.textContent = message;
          stock.hidden = !message;
          buy.disabled = !available && !amount;
          buy.querySelector('span').textContent = atLimit || (!available && amount) ? text.cart : text.addToCart;
        };
        minus.addEventListener('click', () => { count--; refreshPurchase(); });
        plus.addEventListener('click', () => { count++; refreshPurchase(); });
        buy.addEventListener('click', () => {
          const { available, limit, amount } = state();
          if (!available && !amount) return;
          sheet.close();
          add(available ? Math.min(limit, count) : 0);
        });
        sheet.addEventListener('close', () => { count = 1; });
        footer.hidden = false;
      }
    });
    function showInfo(panel = 0) {
      selectView(Number(photos.classList.contains('is-frozen')));
      selectUnit(0);
      syncDetails();
      sheet.showModal();
      sheet.dispatchEvent(new Event('kitchen-view'));
      get('.dish-scroll').scrollTop = get('.dish-frame').scrollTop = 0;
      selectPanel(panel, panel === 1);
    }
    more.addEventListener('click', () => showInfo());
    cook.addEventListener('click', () => showInfo(1));
    bindPhotoGestures(photoButton, flipCard, () => showInfo());
    sheet.addEventListener('click', event => {
      if (event.target !== sheet) return;
      const rect = sheet.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) sheet.close();
    });
  }

  const photoSwitch = root.querySelector('.belgrade-photo-switch');
  const grid = root.querySelector('.belgrade-grid');
  const photoOptions = photoSwitch.querySelectorAll('button');
  function syncPhotoSwitch() {
    const visible = cards.filter(card => !card.hidden);
    photoOptions.forEach((option, index) => {
      const active = visible.every(card =>
        card.querySelector('.belgrade-product-photos').classList.contains('is-frozen') === (index === 1));
      option.setAttribute('aria-pressed', String(active));
    });
  }
  if (typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
    cards.forEach(setupProductInfo);
    grid.classList.add('belgrade-interactive');
    photoSwitch.hidden = false;
    photoOptions.forEach((option, index) => option.addEventListener('click', () => {
      for (const panel of infoPanels.values()) panel.setCardPhoto(index === 1);
      syncPhotoSwitch();
    }));
  }
  const labels = root.querySelectorAll('[data-copy]');
  if (showDrafts) cards.filter(card => card.hasAttribute('data-product-draft')).forEach(card => { card.hidden = false; });
  root.querySelectorAll('[data-cooking-methods]').forEach(group => {
    const methods = group.querySelectorAll('button');
    methods.forEach(method => method.addEventListener('click', () => {
      methods.forEach(button => {
        const selected = button === method;
        button.setAttribute('aria-pressed', String(selected));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
      });
    }));
  });
  const copyAddress = root.querySelector('#copy-address');
  const address = root.querySelector('#pickup-address');
  const copyLabel = copyAddress.querySelector('span');
  let copyTimer;
  copyAddress.hidden = false;
  copyAddress.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
      copyLabel.textContent = copy[document.documentElement.lang].addressCopied;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyLabel.textContent = copy[document.documentElement.lang].manualCopy;
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyLabel.textContent = copy[document.documentElement.lang].copyAddress;
    }, 3000);
  });

  const accessibleLabels = root.querySelectorAll('[data-accessible]');
  const cart = root.querySelector('.reference-cart');
  const renderCart = root.hasAttribute('data-cart-enabled') ? initializeCart() : null;

  function selectLanguage(language) {
    const text = copy[language];
    document.documentElement.lang = language;
    document.title = text.seoTitle;
    root.querySelector('.belgrade-languages').setAttribute('aria-label', text.language);
    root.querySelector('[data-photo-alt]').alt = text.author;
    accessibleLabels.forEach(element => {
      element.setAttribute('aria-label', text[element.dataset.accessible]);
    });

    labels.forEach(element => { element.textContent = text[element.dataset.copy]; });
    root.querySelector('[name="deliveryArea"]')?.setAttribute('placeholder', text.checkoutAreaExample);
    root.querySelector('[name="deliveryStreet"]')?.setAttribute('placeholder', text.checkoutStreetExample);
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.language === language));
    });

    cards.forEach((card, index) => renderProduct(card, products[index], language));
    renderCart?.();
  }

  function renderProduct(card, product, language) {
    const [name, ingredients] = product[language];
    const details = productDetails.get(card.dataset.productId);
    const localized = details?.texts[language];
    const image = card.querySelector('.belgrade-dish');
    card.querySelector('h3').textContent = localized?.name ?? name;
    image.alt = localized?.name ?? name;
    card.querySelector('.belgrade-pack').textContent = details
      ? copy[language].packPieces.replace('{count}', details.pieces) : copy[language][product.pack];
    card.querySelector('.belgrade-ingredients').textContent = localized?.ingredients ?? ingredients;
    card.querySelectorAll('[data-cooking]').forEach(list => {
      const steps = copy[language][list.dataset.cooking];
      [...list.children].forEach((item, index) => {
        const action = item.querySelector('[data-patty-action]') || item;
        action.textContent = steps[index];
      });
    });
    if (details) {
      if (image.getAttribute('src') !== details.photo) image.src = details.photo;
      card.querySelector('[data-copy=weight]').textContent = copy[language].packWeight.replace('{weight}', details.weightGrams);
    }
    infoPanels.get(card)?.refreshCard(language);
  }

  function formatPromotionDate(date, language) {
    return new Intl.DateTimeFormat(language, {
      day: 'numeric', month: 'long', timeZone: 'UTC'
    }).format(new Date(date + 'T00:00:00Z'));
  }

  function initializeCart() {
    const storageKey = 'belgrade-cart-preview-v1';
    const maxQuantity = 99;
    let freeDeliveryAt = 5000;
    let goodsDiscount = null;
    let zonedDelivery = false;
    let freeDeliveryPromotionThrough = null;
    let freeDeliveryAllOrders = false;
    let addressSuggestions = false;
    let quote = null;
    let quoteInput = '';
    // Confirm the apartment for promotion eligibility when continuing from delivery.
    let quoteApartment = '';
    let quoteTimer;
    let quoteVersion = 0;
    const endpoint = root.dataset.orderEndpoint;
    let orderingOpen = false;
    let catalogUnavailable = false;
    const orderingNotice = root.querySelector('.belgrade-ordering-notice');
    const orderingStatus = root.querySelector('[data-ordering-status]');
    const menuLink = root.querySelector('.reference-menu-link');
    const mixDiscount = root.querySelector('[data-mix-discount]');
    const discountHint = root.querySelector('.belgrade-discount-hint');
    const cartBar = root.querySelector('.belgrade-cart-bar');
    const cartSummary = cartBar.querySelector('small');
    const cartOffer = cartBar.querySelector('.cart-bar-offer');
    const cartSaving = cartBar.querySelector('.cart-bar-saving');
    const cartTrack = cartBar.querySelector('.cart-bar-track');
    const cartAmount = cartBar.querySelector('strong');
    let loadingCatalogue = Boolean(endpoint);
    let catalogueVersion = 0;
    let step = 1;
    let submitting = false;
    let successfulOrder = null;
    let requestId = null;
    let requestEmail = null;
    let lastPayload = null;
    let verificationRequired = false;
    let errorLabel = null;
    const catalogue = new Map(cards.map(card => [card.dataset.productId, {
      card,
      draft: card.hasAttribute('data-product-draft'),
      heading: card.querySelector('h3'),
      image: card.querySelector('.belgrade-dish'),
      priceElement: card.querySelector('[data-price]'),
      price: Number(card.querySelector('[data-price]').dataset.price),
      button: card.querySelector('.belgrade-add-to-cart'),
      availability: card.querySelector('.belgrade-availability'),
      orderable: !endpoint && !card.hasAttribute('data-product-draft'),
      pickupAllowed: true,
      deliveryAllowed: true,
      stockPacks: 0
    }]));
    const open = root.querySelector('.belgrade-cart-open');
    const count = open.querySelector('.belgrade-cart-count');
    const dialog = root.querySelector('.belgrade-cart-dialog');
    const frame = dialog.querySelector('.belgrade-cart-frame');
    const mobileCheckout = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const visualViewport = window.visualViewport;
    const empty = dialog.querySelector('.belgrade-cart-empty');
    const items = dialog.querySelector('.belgrade-cart-items');
    const scroll = dialog.querySelector('.belgrade-cart-scroll');
    const progress = dialog.querySelector('.belgrade-cart-progress');
    const stepPanels = [...dialog.querySelectorAll('[data-cart-step]')];
    const receive = stepPanels[1];
    const stages = [...progress.querySelectorAll('button')];
    const brand = dialog.querySelector('.belgrade-checkout-brand');
    const pickupTime = receive.querySelector('.belgrade-pickup-time');
    const methodNotice = receive.querySelector('.belgrade-method-notice');
    const reviewItems = receive.querySelector('.belgrade-review-items');
    const reviewPhotos = reviewItems.querySelector('.belgrade-review-photos');
    const editMethod = dialog.querySelector('.belgrade-edit-method');
    const deliveryReview = dialog.querySelector('.belgrade-delivery-review');
    const footer = dialog.querySelector('.belgrade-cart-footer');
    const summaryNote = footer.querySelector('.belgrade-summary-note');
    const subtotalValue = footer.querySelector('.belgrade-cart-subtotal');
    const discountValue = footer.querySelector('.belgrade-cart-discount');
    const standardFee = footer.querySelector('.belgrade-cart-standard-fee');
    const deliveryFeeValue = footer.querySelector('.belgrade-cart-fee');
    const orderTotalValue = footer.querySelector('.belgrade-cart-total');
    const feeRow = footer.querySelector('.belgrade-fee-row');
    const breakdown = footer.querySelector('.belgrade-breakdown-toggle');
    const compactSummary = footer.querySelector('.belgrade-compact-summary');
    const subtotalLabel = footer.querySelector('.belgrade-subtotal-label');
    const template = root.querySelector('#belgrade-cart-line');
    const quantityTemplate = template.content.querySelector('.belgrade-cart-qty');
    const checkout = dialog.querySelector('.belgrade-checkout');
    const fulfillmentOptions = [...checkout.querySelectorAll('[name=fulfillment]')];
    const addressBox = checkout.querySelector('.belgrade-checkout-address');
    const address = checkout.elements.address;
    const zonedAddress = checkout.querySelector('.belgrade-zoned-address');
    const suggestionList = zonedAddress?.querySelector('.belgrade-address-suggestions');
    const retryQuote = footer.querySelector('.belgrade-quote-retry');
    const deliveryInfo = root.querySelector('[data-copy="deliveryText"]');
    const deliveryPromotion = root.querySelector('[data-delivery-promo]');
    const deliveryBanner = root.querySelector('.delivery-banner');
    const deliveryMethod = deliveryPromotion.closest('.k-method');
    const deliveryHeading = deliveryMethod.querySelector('h3');
    const feeHelp = root.querySelector('[data-delivery-fee-help]');
    const deliveryHint = checkout.querySelector('[data-copy="deliveryHint"]');
    const checkoutDelivery = footer.querySelector('.belgrade-checkout-delivery');
    const destination = checkout.querySelector('.belgrade-checkout-destination');
    const back = dialog.querySelector('.belgrade-checkout-back');
    const next = footer.querySelector('.belgrade-checkout-next');
    const submit = footer.querySelector('.belgrade-checkout-send');
    const error = footer.querySelector('.belgrade-checkout-error');
    const confirmation = dialog.querySelector('.belgrade-checkout-receipt');
    const cartTitle = dialog.querySelector('#belgrade-cart-title');
    const receiptNumber = confirmation.querySelector('.belgrade-receipt-number');
    const receiptAmount = confirmation.querySelector('.belgrade-receipt-amount');
    const receiptPromo = document.createElement('p');
    receiptAmount.before(receiptPromo);
    const telegramLink = dialog.querySelector('.belgrade-telegram-connect');
    const telegramLabel = telegramLink.querySelector('.belgrade-telegram-label');
    const telegramMobileLabel = telegramLink.querySelector('.belgrade-telegram-label-mobile');
    const telegramNotice = confirmation.querySelector('.belgrade-receipt-telegram');
    const orderLink = confirmation.querySelector('.belgrade-my-order');
    const receiptLinks = confirmation.querySelector('.belgrade-receipt-links');
    const copyOrder = confirmation.querySelector('.belgrade-copy-order');
    const copyFeedback = confirmation.querySelector('.belgrade-copy-feedback');
    const copyFallback = confirmation.querySelector('.belgrade-copy-fallback');
    const contactChannel = checkout.elements.contactChannel;
    const contactHandle = checkout.elements.contactHandle;
    const gift = !endpoint ? null : window.setupKitchenGift?.({ checkout, endpoint, stepPanels, discountValue, render, root });
    const quantities = new Map();
    const addressFields = ['area', 'street', 'house'].map(part => ({
      part, input: checkout.elements['delivery' + part[0].toUpperCase() + part.slice(1)]
    }));
    let suggestionVersion = 0;
    let suggestionTimer;
    let suggestionField;

    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      for (const [id, quantity] of Object.entries(stored ?? {})) {
        if (catalogue.has(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= maxQuantity) {
          quantities.set(id, quantity);
        }
      }
    } catch {
      // A blocked storage policy still allows a cart for the current page.
    }

    function saveCart() {
      try {
        localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(quantities)));
      } catch {
        // The in-memory cart remains usable.
      }
    }

    // Use the same published products and pack prices as the visible menu.
    function syncOffers() {
      const node = document.getElementById('kitchen-catalog');
      if (!node || showDrafts || !endpoint || loadingCatalogue) return;
      let data;
      try { data = JSON.parse(node.textContent); } catch { return; }
      const offers = [];
      for (const [id, product] of catalogue) {
        const { card, price } = product;
        if (catalogUnavailable || card.hidden || !product.published) continue;
        const url = document.querySelector('link[rel="canonical"]').href + '#' + card.id;
        const name = product.heading.textContent;
        const image = product.image.src;
        const description = card.querySelector('.belgrade-taste').textContent;
        const offer = {
          '@type': 'Offer', name, description, image, url, price, priceCurrency: 'RSD',
          itemOffered: { '@type': 'Product', sku: id, name, image, description, url }
        };
        // A temporary closure tells us nothing about the number of packs in stock.
        if (orderingOpen) {
          const status = !product.orderable ? 'OutOfStock' : product.stockPacks > 0 ? 'InStock' : 'PreOrder';
          offer.availability = 'https://schema.org/' + status;
        }
        offers.push(offer);
      }
      data.itemListElement = offers;
      const json = JSON.stringify(data);
      if (node.textContent !== json) node.textContent = json;
    }

    // The checkout is cash on delivery/pickup. A saved request is not a sale.
    // Only public catalogue fields and the delivery method may reach the counters.
    function measure(event, lines = quantities, method) {
      if (location.hostname !== 'plate.voronova.online' || location.pathname !== '/belgrade/' ||
          showDrafts || !endpoint || !lines.size) return;
      try {
        const items = Array.from(lines, ([id, quantity]) => {
          const product = catalogue.get(id);
          return { item_id: id, item_name: product.heading.textContent, price: product.price, quantity };
        });
        const params = { currency: 'RSD', items, item_list_id: 'belgrade_kitchen' };
        if (method === 'pickup' || method === 'delivery') params.shipping_tier = method;
        if (event === 'add_to_cart' || event === 'remove_from_cart') {
          params.value = items[0].price * items[0].quantity;
        }
        window.gtag?.('event', event === 'order_created' ? 'kitchen_order_created' : event, params);
      } catch { /* Analytics must never block checkout. */ }
      try {
        window.SmartPlateMetrika?.goal('kitchen_' + event);
      } catch { /* The counters can be blocked independently. */ }
    }

    let menuView;
    if (window.IntersectionObserver && !showDrafts) {
      menuView = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        if (loadingCatalogue || catalogUnavailable) return;
        menuView.disconnect();
        menuView = null;
        measure('view_item_list', new Map([...catalogue].filter(([, p]) => p.published && !p.card.hidden)
          .map(([id]) => [id, 1])));
      });

    }

    function change(id, delta, restoreFocus) {
      if (submitting || (delta > 0 && !catalogue.get(id).orderable)) return;
      const previous = quantities.get(id) ?? 0;
      const quantity = Math.max(0, Math.min(maxQuantity, previous + delta));
      if (quantity > 0) quantities.set(id, quantity);
      else quantities.delete(id);
      successfulOrder = null;
      errorLabel = null;
      saveCart();
      render();
      if (previous !== quantity) measure(quantity > previous ? 'add_to_cart' : 'remove_from_cart',
        new Map([[id, Math.abs(quantity - previous)]]));
      if (restoreFocus) {
        const row = [...items.children].find(element => element.dataset.productId === id);
        const control = row?.querySelector(`[data-change="${delta}"]:enabled`) ??
          row?.querySelector('[data-change]:enabled') ?? dialog.querySelector('.belgrade-cart-close');
        control.focus();
      }
    }

    function addressData() {
      return Object.fromEntries(['area', 'street', 'house', 'apartment', 'entrance', 'floor', 'comment'].map(key => [
        key, checkout.elements['delivery' + key[0].toUpperCase() + key.slice(1)].value.trim()
      ]));
    }

    function clearSuggestions() {
      suggestionVersion++;
      window.clearTimeout(suggestionTimer);
      suggestionField = null;
      if (suggestionList) {
        suggestionList.hidden = true;
        suggestionList.replaceChildren();
      }
    }

    function positionSuggestions() {
      if (mobileCheckout.matches || !suggestionField || suggestionList.hidden) return;
      const field = suggestionField.getBoundingClientRect();
      const viewport = scroll.getBoundingClientRect();
      const available = dialog.getBoundingClientRect().bottom - field.bottom;
      suggestionList.style.setProperty('--suggestions-top', `${field.bottom}px`);
      suggestionList.style.setProperty('--suggestions-left', `${field.left}px`);
      suggestionList.style.setProperty('--suggestions-width', `${field.width}px`);
      suggestionList.style.setProperty('--suggestions-space', `${Math.max(0, Math.floor(available))}px`);
      suggestionList.style.setProperty('--suggestions-visibility',
        field.bottom <= viewport.top || field.top >= viewport.bottom ? 'hidden' : 'visible');
    }

    function syncCartViewport() {
      if (!dialog.open || !mobileCheckout.matches || !visualViewport) return;
      // Leave pinch zoom to the browser. At normal scale, fit above the keyboard.
      if (visualViewport.scale !== 1) {
        dialog.style.removeProperty('--cart-viewport-height');
        dialog.style.removeProperty('--cart-viewport-top');
        return;
      }
      dialog.style.setProperty('--cart-viewport-height', `${visualViewport.height}px`);
      dialog.style.setProperty('--cart-viewport-top', `${Math.max(0, visualViewport.offsetTop)}px`);
    }

    function revealActiveField() {
      const field = document.activeElement;
      if (!dialog.open || !mobileCheckout.matches || (visualViewport && visualViewport.scale !== 1) ||
          !checkout.contains(field) || !field.matches('input, textarea, select')) return;
      const bounds = field.getBoundingClientRect();
      const viewport = scroll.getBoundingClientRect();
      const top = viewport.top + 8;
      const bottom = viewport.bottom - 8;
      const suggestions = field === suggestionField && !suggestionList.hidden
        ? suggestionList
        : null;
      const contentBottom = Math.min(suggestions?.getBoundingClientRect().bottom ?? bounds.bottom,
        bounds.top + Math.max(bounds.height, bottom - top));
      if (bounds.top < top) scroll.scrollTop -= top - bounds.top;
      else if (contentBottom > bottom) scroll.scrollTop += contentBottom - bottom;
    }

    function showCart() {
      dialog.showModal();
      syncCartViewport();
      if (step === 1) measure('view_cart');
    }

    function updateQuantity(control, product, quantity, text) {
      const name = product.heading.textContent;
      const decrease = control.querySelector('[data-change="-1"]');
      const increase = control.querySelector('[data-change="1"]');
      decrease.setAttribute('aria-label', text.cartDecrease + ': ' + name);
      increase.setAttribute('aria-label', text.cartIncrease + ': ' + name);
      increase.disabled = submitting || !product.orderable || quantity >= maxQuantity;
      decrease.disabled = submitting;
      control.querySelector('.belgrade-cart-units').textContent = String(quantity);
    }

    function suggestFor(target) {
      clearSuggestions();
      if (!addressSuggestions || !zonedDelivery || step !== 2 || !suggestionList) return;
      const index = addressFields.findIndex(field => field.input === target);
      if (index < 0) return;
      const { part, input } = addressFields[index];
      const { area, street } = addressData();
      const query = input.value.trim();
      if ((part === 'street' && (!area || !query)) || (part === 'house' && (!area || !street))) return;
      suggestionField = input;
      const version = suggestionVersion;
      suggestionTimer = window.setTimeout(async () => {
        try {
          const url = new URL('address-suggestions', new URL(endpoint, location.href));
          const response = await fetch(url, {
            method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ field: part, query, ...(part !== 'area' && { area }), ...(part === 'house' && { street }) })
          });
          if (!response.ok || version !== suggestionVersion) return;
          const { suggestions } = await response.json();
          if (version !== suggestionVersion || !suggestions.length) return;
          for (const { value } of suggestions) {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = value;
            button.addEventListener('mousedown', event => {
              // Safari can blur the input and remove this button before click fires.
              if (event.button === 0) event.preventDefault();
            });
            button.addEventListener('click', () => {
              input.value = value;
              clearSuggestions();
              render();
              const nextField = addressFields[index + 1]?.input;
              (nextField ?? input).focus();
              if (!nextField) clearSuggestions();
            });
            item.append(button);
            suggestionList.append(item);
          }
          input.closest('.belgrade-address-field').append(suggestionList);
          suggestionList.hidden = false;
          suggestionList.scrollTop = 0;
          positionSuggestions();
          revealActiveField();
        } catch {
          // The checkout still accepts a typed address when suggestions are unavailable.
        }
      }, 220);
    }

    function scheduleQuote(input) {
      const signature = input ? JSON.stringify(input) : '';
      if (signature === quoteInput) return;
      quoteInput = signature;
      quote = input ? { kind: 'loading' } : null;
      window.clearTimeout(quoteTimer);
      const version = ++quoteVersion;
      if (!input) return;
      quoteTimer = window.setTimeout(async () => {
        try {
          const url = new URL('delivery-quote', new URL(endpoint, location.href));
          const response = await fetch(url, {
            method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input)
          });
          if (!response.ok) throw new Error('Quote unavailable');
          const result = await response.json();
          if (version !== quoteVersion) return;
          quote = result;
        } catch {
          if (version !== quoteVersion) return;
          quote = { kind: 'error' };
        }
        render();
      }, 350);
    }

    function showStep(value) {
      clearSuggestions();
      step = value;
      breakdown.setAttribute('aria-expanded', 'false');
      render();
      scroll.scrollTop = 0;
      frame.scrollTop = 0;
      stepPanels[step - 1].querySelector('h3').focus({ preventScroll: true });
    }

    function advance() {
      if (next.disabled || step === 3) return;
      if (step === 2 && checkout.elements.fulfillment.value === 'delivery') {
        const fields = zonedDelivery
          ? ['deliveryArea', 'deliveryStreet', 'deliveryHouse'].map(name => checkout.elements[name]) : [address];
        if (!fields.every(field => field.reportValidity())) return;
        if (zonedDelivery) {
          const apartment = checkout.elements.deliveryApartment.value.trim();
          if (apartment !== quoteApartment && errorLabel === 'quoteChanged') errorLabel = null;
          quoteApartment = apartment;
        }
      }
      showStep(step + 1);
      if (step === 2) measure('begin_checkout');
      if (step === 3) measure('add_shipping_info', quantities, checkout.elements.fulfillment.value);
    }

    function render() {
      const language = document.documentElement.lang;
      const text = copy[language];
      const money = new Intl.NumberFormat(language);
      const packs = new Intl.PluralRules(language);
      if (orderingStatus) {
        orderingStatus.dataset.open = String(orderingOpen && !loadingCatalogue && !catalogUnavailable);
        const orderingLabel = loadingCatalogue ? text.checking :
          catalogUnavailable ? text.orderingUnavailable : orderingOpen ? text.orderingOpen : text.closed;
        if (orderingStatus.textContent !== orderingLabel) orderingStatus.textContent = orderingLabel;
        orderingNotice.hidden = loadingCatalogue || (orderingOpen && !catalogUnavailable);
        if (!orderingNotice.hidden) orderingNotice.textContent = orderingLabel;
      }
      const formatPrice = value => money.format(value) + ' RSD';
      const formatPacks = value => money.format(value) + ' ' + (text.stockPacks[packs.select(value)] ?? text.stockPacks.other);
      let startingPrice = Infinity;
      let subtotal = 0;
      let units = 0;
      const rows = document.createDocumentFragment();
      for (const [id, product] of catalogue) {
        if (!product.card.hidden) startingPrice = Math.min(startingPrice, product.price);
        const quantity = quantities.get(id) ?? 0;
        product.button.hidden = quantity > 0;
        product.counter.hidden = quantity === 0;
        if (quantity) updateQuantity(product.counter, product, quantity, text);
        product.button.disabled = !product.orderable || submitting;
        if (endpoint) {
          product.priceElement.textContent = formatPrice(product.price);
          if (product.draft && product.card.dataset.published !== 'true') {
            delete product.availability.dataset.stock;
            product.availability.textContent = text.productDraft;
            continue;
          }
          const count = product.stockPacks;
          let availability = text.stockPreorder;
          let stock = 'neutral';
          if (loadingCatalogue) availability = text.checking;
          else if (catalogUnavailable) availability = text.orderingUnavailable;
          else if (!orderingOpen) availability = text.closed;
          else if (!product.orderable) availability = text.stockUnavailable;
          else if (count > 0 && quantity > count) {
            availability = text.stockAvailable + ' · ' + formatPacks(count) + '. ' +
              text.extraPacks.replace('{packs}', formatPacks(quantity - count));
          } else if (count === 1) {
            availability = text.stockLastPack;
            stock = 'last';
          } else if (count > 1) {
            availability = text.stockAvailable + ' · ' + formatPacks(count);
            stock = 'available';
          }
          product.availability.dataset.stock = stock;
          product.availability.textContent = availability;
        }
      }
      for (const panel of infoPanels.values()) panel.refresh();
      menuLink.textContent = orderingOpen && Number.isFinite(startingPrice)
        ? text.menuPrice.replace('{price}', formatPrice(startingPrice)) : text.viewMenu;
      for (const [id, quantity] of quantities) {
        const product = catalogue.get(id);
        const line = template.content.firstElementChild.cloneNode(true);
        const name = product.heading.textContent;
        const total = product.price * quantity;
        subtotal += total;
        units += quantity;
        line.dataset.productId = id;
        line.querySelector('.belgrade-cart-photo').src = product.image.src;
        line.querySelector('.belgrade-cart-name').textContent = name;
        updateQuantity(line, product, quantity, text);
        line.querySelector('.belgrade-cart-line-total').textContent = formatPrice(total);
        line.querySelectorAll('[data-change]').forEach(button => {
          button.addEventListener('click', () => change(id, Number(button.dataset.change), true));
        });
        rows.append(line);
      }
      const focusedChange = items.contains(document.activeElement) ? document.activeElement.dataset.change : null;
      const focusedId = focusedChange && document.activeElement.closest('[data-product-id]').dataset.productId;
      items.replaceChildren(rows);
      if (focusedId) {
        const item = [...items.children].find(row => row.dataset.productId === focusedId);
        item?.querySelector(`[data-change="${focusedChange}"]:enabled`)?.focus({ preventScroll: true });
      }
      count.textContent = String(units);
      open.setAttribute('aria-label', text.cart + ' (' + units + ')');
      if (units === 0) step = 1;
      empty.hidden = units > 0 || Boolean(successfulOrder);
      progress.hidden = units === 0;
      for (const panel of stepPanels) panel.hidden = Number(panel.dataset.cartStep) !== step || Boolean(successfulOrder);
      stepPanels[0].querySelector('h3').hidden = units === 0;
      footer.hidden = units === 0;
      subtotalValue.textContent = formatPrice(subtotal);
      const discount = !gift?.promo && goodsDiscount && units >= goodsDiscount.minPacks
        ? Math.round(subtotal * goodsDiscount.percent / 100) : 0;
      const discountLabel = goodsDiscount ? text.goodsDiscount.replace('{percent}', goodsDiscount.percent) : '';
      discountHint.hidden = !!gift?.promo || !goodsDiscount || !orderingOpen;
      mixDiscount.hidden = discountHint.hidden;
      cartOffer.hidden = discountHint.hidden;
      if (!discountHint.hidden) {
        discountHint.textContent = text.deal.replace('{percent}', goodsDiscount.percent).replace('{packs}', goodsDiscount.minPacks);
        mixDiscount.textContent = discountHint.textContent;
        const { minPacks, percent } = goodsDiscount;
        cartOffer.classList.toggle('is-applied', discount > 0);
        if (discount) {
          const saving = discountLabel + ' · −' + formatPrice(discount);
          if (cartSaving.textContent !== saving) cartSaving.textContent = saving;
        } else {
          const [before, after] = text.remaining.replace('{packs}', formatPacks(minPacks - units)).split('{percent}%');
          const rate = percent + '%';
          if (cartSaving.textContent !== before + rate + after) {
            const highlight = document.createElement('b');
            highlight.textContent = rate;
            cartSaving.replaceChildren(before, highlight, after);
          }
        }
        if (cartTrack.childElementCount !== minPacks) {
          cartTrack.replaceChildren(...Array.from({ length: minPacks }, () => document.createElement('span')));
        }
        [...cartTrack.children].forEach((segment, index) => segment.classList.toggle('is-filled', index < units));
      }
      cartBar.hidden = units === 0;
      const summary = formatPacks(units);
      if (cartSummary.textContent !== summary) cartSummary.textContent = summary;
      const personal = gift?.update({ step, units, subtotal, discount, formatPrice, submitting }) ?? { saving: 0 };
      const net = subtotal - discount - personal.saving;
      const amount = formatPrice(net);
      if (cartAmount.textContent !== amount) cartAmount.textContent = amount;
      if (discountValue) {
        discountValue.previousElementSibling.textContent = discountLabel;
        discountValue.closest('p').hidden = discount === 0;
        discountValue.textContent = '−' + formatPrice(discount);
      }
      checkout.hidden = step === 1;
      contactHandle.closest('label').hidden = contactHandle.disabled = contactChannel.value === 'phone';
      const cartProducts = [...quantities.keys()].map(id => catalogue.get(id));
      for (const radio of fulfillmentOptions) {
        radio.disabled = cartProducts.some(product => !product[radio.value + 'Allowed']);
      }
      const eligible = fulfillmentOptions.filter(radio => !radio.disabled);
      if (eligible.length && !eligible.some(radio => radio.checked)) eligible[0].checked = true;
      summaryNote.hidden = step !== 1 || !orderingOpen || !eligible.some(radio => radio.value === 'delivery');
      const promoTemplate = freeDeliveryAllOrders ? text.promotionAllOrders : text.promotionBanner;
      const promoDate = freeDeliveryPromotionThrough ? formatPromotionDate(freeDeliveryPromotionThrough, language) : '';
      const promoBanner = promoDate ? promoTemplate.replace('{date}', promoDate) : '';
      summaryNote.textContent = promoBanner || (!zonedDelivery && subtotal >= freeDeliveryAt
        ? text.cartFreeDelivery : text.deliveryZoneText);
      const deliverySelected = eligible.some(radio => radio.checked && radio.value === 'delivery');
      const useQuote = zonedDelivery && deliverySelected;
      stages.forEach((button, index) => {
        const stage = index + 1;
        button.disabled = submitting || stage >= step;
        button.classList.toggle('is-complete', stage < step);
        if (stage === step) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      brand.hidden = !units;
      cartTitle.hidden = Boolean(units);
      dialog.setAttribute('aria-labelledby', units ? stepPanels[step - 1].getAttribute('aria-labelledby') : cartTitle.id);
      next.firstElementChild.textContent = step === 1 ? text.chooseMethod : text.goContacts;
      subtotalLabel.textContent = text.cartSubtotal + ' · ' + formatPacks(units);
      pickupTime.hidden = deliverySelected || !eligible.length;
      reviewItems.disabled = editMethod.disabled = submitting;
      reviewItems.querySelector('small').textContent = formatPacks(units);
      if (step === 2) {
        reviewPhotos.replaceChildren(...cartProducts.slice(0, 4).map(product => {
          const photo = new Image(40, 40);
          photo.alt = '';
          photo.src = product.image.src;
          return photo;
        }));
      }
      checkout.elements.name.placeholder = text.checkoutNameHint;
      checkout.elements.email.placeholder = text.checkoutEmailHint;
      addressBox.hidden = !deliverySelected || useQuote;
      address.disabled = addressBox.hidden;
      address.required = !addressBox.hidden;
      zonedAddress.hidden = !useQuote;
      zonedAddress.disabled = !useQuote;
      const { area, street, house, apartment } = useQuote ? addressData() : {};
      scheduleQuote(step > 1 && useQuote && orderingOpen && subtotal && area && street && house
        ? { area, street, house, apartment: quoteApartment, subtotalRsd: subtotal, packs: units,
            ...(gift?.promo && { promo: gift.promo }) } : null);
      const mobile = mobileCheckout.matches;
      const manualQuote = useQuote && quote?.kind === 'manual';
      const reviewPromotion = manualQuote && (freeDeliveryPromotionThrough || quote.reason === 'promotion_address_review');
      let deliveryText = subtotal >= freeDeliveryAt ? text.cartFreeDelivery : text.cartDeliveryPending;
      let fee = !deliverySelected || subtotal >= freeDeliveryAt ? 0 : null;
      deliveryMethod.classList.toggle('has-promotion', Boolean(promoDate));
      deliveryPromotion.hidden = !promoDate;
      deliveryPromotion.textContent = freeDeliveryAllOrders ? text.offerThrough.replace('{date}', promoDate) : promoBanner;
      deliveryHeading.textContent = freeDeliveryAllOrders ? text.freeCityDelivery : text.delivery;
      deliveryBanner.hidden = !promoDate;
      if (promoDate) {
        deliveryBanner.querySelector('strong').textContent = freeDeliveryAllOrders ? text.freeCityDelivery : promoBanner;
        deliveryBanner.querySelector('div span').textContent = freeDeliveryAllOrders
          ? text.offerTerms.replace('{date}', promoDate) : text.deliveryPromotionText;
      }
      feeHelp.hidden = freeDeliveryAllOrders;
      deliveryHint.textContent = freeDeliveryAllOrders ? promoBanner : text.deliveryHint;
      if (zonedDelivery) {
        deliveryInfo.textContent = freeDeliveryAllOrders ? text.allOrdersText
          : freeDeliveryPromotionThrough ? text.deliveryPromotionText : text.deliveryZoneText;
        const prompt = freeDeliveryAllOrders ? text.addressPrompt : text.quotePrompt;
        const quoteMessages = {
          loading: freeDeliveryAllOrders ? text.checkoutFeeAddressReview : text.quoteLoading,
          incomplete: prompt, error: text.quoteError,
          manual: freeDeliveryAllOrders ? text.addressReview
            : !reviewPromotion ? text.quoteManual : mobile ? text.mobileAddressReview : text.promotionAddressReview,
          unavailable: text.quoteUnavailable
        };
        fee = deliverySelected ? quote?.deliveryFeeRsd ?? null : 0;
        deliveryText = !deliverySelected ? text.pickupText : quote?.kind === 'quoted'
          ? text.checkoutDeliveryFee + ' · ' + formatPrice(quote.deliveryFeeRsd)
          : quoteMessages[quote?.kind] ?? prompt;
      } else deliveryInfo.textContent = loadingCatalogue || catalogUnavailable ? text.deliveryZoneText : text.deliveryText;
      let promotionCopy = '';
      if (useQuote && quote?.kind === 'quoted') {
        if (quote.freeDeliveryThrough && fee === 0) {
          promotionCopy = text.promotionAllOrders.replace('{date}', formatPromotionDate(quote.freeDeliveryThrough, language));
        } else if (quote.rateReason === 'promotion_first' && fee === 0) promotionCopy = text.promotionFirst;
        else if (quote.rateReason === 'promotion_repeat') promotionCopy = text.promotionRepeat.replace('{price}', formatPrice(fee));
      }
      const fulfillmentMessage = eligible.length === 0 ? text.fulfillmentUnavailable : eligible.length === 1
        ? (deliverySelected ? text.deliveryOnlyCart : text.pickupOnlyCart) : '';
      methodNotice.hidden = !fulfillmentMessage;
      methodNotice.textContent = fulfillmentMessage;
      const notice = promotionCopy || (fee === null ? deliveryText : '');
      // Keep longer messages in the scrollable form on the final step.
      deliveryReview.hidden = !notice;
      deliveryReview.textContent = notice;
      checkoutDelivery.textContent = step === 1 ? (!eligible.length ? fulfillmentMessage : '') : step === 2 ? notice : '';
      checkoutDelivery.hidden = !checkoutDelivery.textContent;
      checkoutDelivery.classList.toggle('belgrade-delivery-notice', manualQuote);
      feeRow.hidden = step === 1 || !eligible.length || (useQuote && ['unavailable', 'error'].includes(quote?.kind));
      feeRow.firstElementChild.textContent = deliverySelected ? text.checkoutDeliveryFee : text.pickup;
      deliveryFeeValue.textContent = fee === null
        ? (manualQuote ? (reviewPromotion ? text.checkoutFeeAddressReview : text.checkoutFeePending) : text.checkoutTotalAddressReview)
        : fee === 0 ? text.freeLabel : formatPrice(fee);
      if (standardFee) {
        standardFee.hidden = !promotionCopy || quote.standardDeliveryFeeRsd <= fee;
        standardFee.textContent = standardFee.hidden ? '' : formatPrice(quote.standardDeliveryFeeRsd);
      }
      const goodsOnly = step === 1 || !eligible.length;
      orderTotalValue.previousElementSibling.textContent = goodsOnly || (mobile && fee === null)
        ? text.goodsTotal : fee === null ? text.withoutDelivery : text.cartTotal;
      let fulfillment = mobile && !summaryNote.hidden ? promoBanner : '';
      if (mobile && !feeRow.hidden) {
        if (!deliverySelected) fulfillment = text.freePickup;
        else if (fee === null) fulfillment = text.deliveryToConfirm;
        else fulfillment = fee === 0 ? text.deliveryFree : text.checkoutDeliveryFee + ' ' + formatPrice(fee);
      }
      const shortSummary = [discount ? discountLabel : '', personal.label, fulfillment].filter(Boolean).join(' · ');
      if (compactSummary.textContent !== shortSummary) compactSummary.textContent = shortSummary;
      const totalLabel = formatPrice(net + (goodsOnly ? 0 : fee ?? 0));
      if (orderTotalValue.textContent !== totalLabel) {
        orderTotalValue.textContent = totalLabel;
        if (dialog.open && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
          orderTotalValue.animate?.([{ transform: 'translateY(3px)', opacity: .65 }, { transform: 'none', opacity: 1 }], 200);
        }
      }
      destination.previousElementSibling.textContent = deliverySelected ? text.delivery : text.pickup;
      destination.textContent = !deliverySelected ? text.pickupPlace :
        (useQuote ? [area, [street, house].filter(Boolean).join(' '), apartment && text.aptShort + ' ' + apartment]
          .filter(Boolean).join(', ') : address.value.trim());
      editMethod.setAttribute('aria-label', [text.editMethod, destination.previousElementSibling.textContent, destination.textContent].join('. '));
      if (retryQuote) retryQuote.hidden = step === 1 || !useQuote || quote?.kind !== 'error';
      const canOrder = !submitting && orderingOpen && eligible.length > 0 && !cartProducts.some(product => !product.orderable);
      back.hidden = step === 1;
      back.disabled = submitting;
      next.hidden = step === 3;
      next.disabled = !canOrder || (step === 2 && useQuote && !quote?.key);
      const verification = checkout.elements.verificationCode;
      verification.disabled = !verificationRequired;
      verification.closest('label').hidden = !verificationRequired;
      submit.hidden = step !== 3;
      submit.textContent = manualQuote ? text.quoteManualSubmit : text.checkoutSubmit;
      submit.disabled = !canOrder || gift?.blocked || (useQuote && !quote?.key);
      error.hidden = !errorLabel || (step !== 3 && errorLabel.startsWith('checkoutVerification'));
      error.textContent = errorLabel ? text[errorLabel] : '';
      confirmation.hidden = !successfulOrder;
      cartTitle.textContent = successfulOrder ? text.checkoutSavedTitle : text.cart;
      const link = successfulOrder?.telegramLink ?? '';
      const trackingPath = successfulOrder?.trackingPath ?? '';
      orderLink.hidden = copyOrder.hidden = !/^\/belgrade\/order\.html#[0-9a-f-]{36}$/.test(trackingPath);
      if (orderLink.hidden) {
        orderLink.removeAttribute('href');
        copyFeedback.hidden = copyFallback.hidden = true;
      } else orderLink.href = trackingPath;
      telegramLink.hidden = !/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\?start=[A-Za-z0-9_-]{1,64}$/.test(link);
      if (telegramLink.hidden) telegramLink.removeAttribute('href');
      else telegramLink.href = link;
      const preferTelegram = successfulOrder?.contactChannel === 'telegram' && !telegramLink.hidden;
      const primaryLink = preferTelegram ? telegramLink : orderLink;
      const secondaryLink = preferTelegram ? orderLink : telegramLink;
      if (telegramNotice) telegramNotice.hidden = !preferTelegram;
      if (preferTelegram && telegramNotice) {
        if (telegramLink.parentElement !== telegramNotice) telegramNotice.lastElementChild.before(telegramLink);
      } else if (primaryLink.nextElementSibling !== receiptLinks) {
        receiptLinks.before(primaryLink);
      }
      if (secondaryLink.parentElement !== receiptLinks) receiptLinks.append(secondaryLink);
      primaryLink.classList.replace('belgrade-order-secondary', 'belgrade-order-primary');
      secondaryLink.classList.replace('belgrade-order-primary', 'belgrade-order-secondary');
      telegramLabel.textContent = preferTelegram ? text.checkoutFollowTelegram : text.checkoutTelegram;
      telegramLink.setAttribute('aria-label', telegramLabel.textContent);
      telegramMobileLabel.textContent = text.checkoutFollowTelegram;
      if (successfulOrder) {
        receiptNumber.textContent = text.checkoutOrderNumber.replace('{number}', successfulOrder.orderNumber);
        receiptPromo.hidden = !successfulOrder.promoLabel;
        receiptPromo.textContent = successfulOrder.promoLabel ? successfulOrder.promoLabel + ' · −' + formatPrice(successfulOrder.goodsDiscountRsd) : '';
        receiptAmount.textContent = successfulOrder.totalRsd === null
          ? (zonedDelivery ? text.quoteManualReceipt : text.cartDeliveryPending)
          : text.cartTotal + ' · ' + formatPrice(successfulOrder.totalRsd);
      }
      if (endpoint) {
        const note = dialog.querySelector('.belgrade-cart-note');
        note.hidden = !root.hasAttribute('data-checkout-preview');
        note.textContent = text.checkoutPreview;
      }
      positionSuggestions();
      return subtotal;
    }

    async function refreshCatalogue() {
      if (!endpoint) return;
      const version = ++catalogueVersion;
      try {
        const response = await fetch(new URL('catalog', new URL(endpoint, location.href)), { credentials: 'omit' });
        if (!response.ok) throw new Error('Catalog unavailable');
        const result = await response.json();
        if (version !== catalogueVersion) return;
        catalogUnavailable = false;
        orderingOpen = result.orderingOpen === true;
        zonedDelivery = result.zonedDelivery === true && Boolean(zonedAddress && retryQuote);
        const through = zonedDelivery && orderingOpen ? result.freeDeliveryPromotionThrough ?? null : null;
        const allOrders = Boolean(through) && result.freeDeliveryAllOrders === true;
        if (through !== freeDeliveryPromotionThrough || allOrders !== freeDeliveryAllOrders) {
          if (quote?.key && step === 3 && !submitting && !errorLabel && (!through || !allOrders)) {
            errorLabel = 'quoteChanged';
          }
          quoteInput = '';
        }
        freeDeliveryPromotionThrough = through;
        freeDeliveryAllOrders = allOrders;
        addressSuggestions = zonedDelivery && result.addressSuggestions === true;
        const channels = Array.isArray(result.contactChannels) ? result.contactChannels : [];
        for (const option of [...contactChannel.options].slice(1)) {
          option.disabled = option.hidden = !channels.includes(option.value);
        }
        if (contactChannel.selectedOptions[0]?.disabled) contactChannel.value = 'phone';
        contactChannel.closest('label').hidden = ![...contactChannel.options].slice(1).some(option => !option.disabled);
        if (Number.isInteger(result.freeDeliveryAtRsd)) freeDeliveryAt = result.freeDeliveryAtRsd;
        goodsDiscount = result.goodsDiscount ?? null;
        const byId = new Map(result.products.map(product => [product.id, product]));
        for (const [id, product] of catalogue) {
          const updated = byId.get(id);
          product.published = Boolean(updated);
          product.orderable = orderingOpen && updated?.orderable === true;
          product.pickupAllowed = updated?.pickupAllowed !== false;
          product.deliveryAllowed = updated?.deliveryAllowed !== false;
          if (product.draft) {
            product.card.hidden = !updated && !showDrafts;
            product.card.dataset.published = String(Boolean(updated));
            if (updated?.details) productDetails.set(id, updated.details);
            else productDetails.delete(id);
            renderProduct(product.card, products[cards.indexOf(product.card)], document.documentElement.lang);
            if (orderingOpen && !updated && quantities.delete(id)) saveCart();
          }
          if (updated) {
            product.price = updated.priceRsd;
            product.stockPacks = updated.stockPacks;
          }
        }
      } catch {
        if (version !== catalogueVersion) return;
        catalogUnavailable = true;
        orderingOpen = false;
        goodsDiscount = null;
        freeDeliveryPromotionThrough = null;
        freeDeliveryAllOrders = false;
        for (const product of catalogue.values()) product.orderable = false;
      }
      loadingCatalogue = false;
      syncPhotoSwitch();
      render();
      syncOffers();
      if (!catalogUnavailable) menuView?.observe(grid);
      // The initial fragment can target a card hidden until the catalog loads.
      if (version === 1 && !catalogUnavailable && location.hash && window.scrollY === 0) {
        const target = catalogue.get(location.hash.slice(1));
        if (target?.draft && target.published) target.card.scrollIntoView({ block: 'start' });
      }
    }

    zonedAddress?.addEventListener('input', event => {
      if (addressFields.some(field => field.input === event.target)) {
        if (errorLabel === 'quoteChanged') errorLabel = null;
        render();
        suggestFor(event.target);
      }
    });
    zonedAddress?.addEventListener('focusin', event => {
      if (!suggestionList?.contains(event.target)) suggestFor(event.target);
    });
    zonedAddress?.addEventListener('focusout', event => {
      if (!zonedAddress.contains(event.relatedTarget)) clearSuggestions();
    });
    zonedAddress?.addEventListener('keydown', event => {
      if (suggestionList?.hidden !== false) return;
      if (event.key === 'ArrowDown' && event.target === suggestionField) {
        event.preventDefault();
        suggestionList.scrollTop = 0;
        suggestionList.querySelector('button')?.focus({ preventScroll: true });
      } else if (event.key === 'Escape') {
        event.preventDefault();
        const input = suggestionField;
        input?.focus({ preventScroll: true });
        clearSuggestions();
      }
    });
    checkout.addEventListener('focusin', event => {
      if (!mobileCheckout.matches || !event.target.matches('input, textarea, select')) return;
      breakdown.setAttribute('aria-expanded', 'false');
      requestAnimationFrame(revealActiveField);
    });
    if (window.ResizeObserver) new ResizeObserver(revealActiveField).observe(scroll);
    scroll.addEventListener('scroll', positionSuggestions);
    window.addEventListener('resize', positionSuggestions);
    mobileCheckout.addEventListener('change', () => { clearSuggestions(); render(); });
    visualViewport?.addEventListener('scroll', syncCartViewport);
    visualViewport?.addEventListener('resize', () => {
      syncCartViewport();
      revealActiveField();
    });
    dialog.addEventListener('close', () => {
      breakdown.setAttribute('aria-expanded', 'false');
      clearSuggestions();
    });
    retryQuote?.addEventListener('click', () => { quoteInput = ''; render(); });
    contactChannel.addEventListener('change', () => { contactHandle.value = ''; });
    checkout.addEventListener('change', render);
    copyOrder.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(orderLink.href);
        copyFeedback.textContent = copy[document.documentElement.lang].checkoutOrderCopied;
        copyFeedback.hidden = false;
      } catch {
        copyFallback.hidden = false;
        copyFallback.value = orderLink.href;
        copyFallback.setAttribute('aria-label', copyOrder.textContent);
        copyFallback.select();
      }
    });
    back.addEventListener('click', () => showStep(step - 1));
    stages.forEach((button, index) => button.addEventListener('click', () => showStep(index + 1)));
    reviewItems.addEventListener('click', () => showStep(1));
    editMethod.addEventListener('click', () => showStep(2));
    breakdown.addEventListener('click', () => {
      breakdown.setAttribute('aria-expanded', String(breakdown.getAttribute('aria-expanded') !== 'true'));
    });
    for (const option of fulfillmentOptions) {
      option.addEventListener('change', () => {
        // Wait for checkout's change handler to reveal the selected fields.
        requestAnimationFrame(() => {
          if (option.value === 'pickup') scroll.scrollTop = 0;
          else option.closest('label').scrollIntoView({ block: 'start' });
        });
      });
    }
    next.addEventListener('click', advance);
    checkout.addEventListener('submit', async event => {
      event.preventDefault();
      if (step === 2) { advance(); return; }
      if (step !== 3) return;
      if (submitting || !orderingOpen || !quantities.size || submit.disabled) return;
      if (![...stepPanels[2].querySelectorAll('input')].every(field => field.reportValidity())) return;
      const phone = checkout.elements.phone;
      const handle = contactHandle.disabled ? '' : contactHandle.value.trim();
      const needsInternationalPhone = !handle && (contactChannel.value === 'whatsapp' || contactChannel.value === 'viber');
      if (needsInternationalPhone && !/^\+[1-9]\d{6,14}$/.test(phone.value.replace(/[\s().-]/g, ''))) {
        phone.setCustomValidity(copy[document.documentElement.lang].checkoutInternationalPhone);
        phone.reportValidity();
        phone.setCustomValidity('');
        return;
      }
      const fields = new FormData(checkout);
      const useQuote = zonedDelivery && fields.get('fulfillment') === 'delivery';
      const order = {
        locale: document.documentElement.lang,
        items: [...quantities].map(([id, quantity]) => ({ id, quantity })),
        expectedSubtotalRsd: render(),
        ...(gift?.promo && { promo: gift.promo }),
        ...(gift?.payload && { gift: gift.payload }),
        name: fields.get('name'),
        email: fields.get('email'),
        phone: fields.get('phone'),
        ...(contactChannel.value !== 'phone' && { contactChannel: contactChannel.value }),
        ...(handle && { contactHandle: handle }),
        fulfillment: fields.get('fulfillment'),
        address: fields.get('address') ?? undefined,
        ...(useQuote && { deliveryAddress: addressData(), deliveryQuoteKey: quote?.key }),
        contactConsent: fields.has('contactConsent')
      };
      if (gift?.blocked) return;
      const signature = JSON.stringify(order);
      if (lastPayload && lastPayload !== signature) {
        errorLabel = 'checkoutFailed';
        render();
        return;
      }
      const email = order.email.trim().toLowerCase();
      const verification = checkout.elements.verificationCode;
      if (requestEmail !== email) {
        requestId = crypto.randomUUID();
        requestEmail = email;
        verification.value = '';
        verificationRequired = false;
      }
      lastPayload = signature;
      submitting = true;
      const submittedQuoteInput = quoteInput;
      errorLabel = null;
      render();
      try {
        const response = await fetch(endpoint, {
          method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...order, requestId, ...(verificationRequired && verification.value && {
            verificationCode: verification.value
          }) })
        });
        const result = await response.json();
        if (response.ok) {
          successfulOrder = result;
          gift?.reset();
          if (result.orderNumber) measure('order_created', quantities, result.fulfillment);
          lastPayload = null;
          requestId = requestEmail = null;
          verificationRequired = false;
          quantities.clear();
          checkout.reset();
          quoteApartment = '';
          saveCart();
          await refreshCatalogue();
          confirmation.focus();
        } else if (response.status === 403 && ['ORDER_VERIFICATION_REQUIRED', 'ORDER_VERIFICATION_INVALID'].includes(result.error)) {
          lastPayload = null;
          verificationRequired = true;
          verification.value = '';
          errorLabel = result.error === 'ORDER_VERIFICATION_REQUIRED' ? 'checkoutVerificationRequired' : 'checkoutVerificationInvalid';
        } else if (response.status === 403 && result.error === 'ORDER_VERIFICATION_EXPIRED') {
          lastPayload = null;
          verificationRequired = false;
          verification.value = '';
          requestId = requestEmail = null;
          errorLabel = 'checkoutVerificationExpired';
        } else if (response.status === 409 && result.error === 'DISCOUNT_INVALID') {
          lastPayload = null;
          gift?.failed();
        } else if (response.status === 429 || (response.status === 503 && result.error === 'ORDER_VERIFICATION_UNAVAILABLE')) {
          if (['ORDER_RATE_LIMIT', 'ORDER_VERIFICATION_UNAVAILABLE'].includes(result.error)) lastPayload = null;
          errorLabel = response.status === 429 ? 'checkoutRateLimit' : 'checkoutVerificationUnavailable';
        } else if (response.status === 503 && result.error === 'ORDERING_CLOSED') {
          lastPayload = null;
          errorLabel = 'closed';
          await refreshCatalogue();
        } else if (response.status === 409 && result.error === 'DELIVERY_QUOTE_CHANGED') {
          lastPayload = null;
          if (quoteInput === submittedQuoteInput) quote = result.quote;
          errorLabel = 'quoteChanged';
          if (quote?.kind === 'unavailable') showStep(2);
        } else if (response.status === 409 && result.error === 'DELIVERY_MODE_CHANGED') {
          lastPayload = null;
          errorLabel = 'quoteChanged';
          await refreshCatalogue();
        } else if (response.status === 409 && result.error === 'PRICE_CHANGED') {
          lastPayload = null;
          errorLabel = 'checkoutPriceChanged';
          await refreshCatalogue();
        } else if (response.status === 409 && ['PRODUCT_UNAVAILABLE', 'PRODUCT_FULFILLMENT_UNAVAILABLE'].includes(result.error)) {
          lastPayload = null;
          errorLabel = 'checkoutUnavailable';
          await refreshCatalogue();
        } else {
          if (response.status === 400) lastPayload = null;
          errorLabel = response.status === 400 ? 'checkoutInvalid' : 'checkoutFailed';
        }
      } catch {
        errorLabel = 'checkoutFailed';
      } finally {
        submitting = false;
        render();
        if (errorLabel === 'checkoutVerificationRequired' || errorLabel === 'checkoutVerificationInvalid') verification.focus();
      }
    });

    cart.hidden = true;
    open.hidden = false;
    open.addEventListener('click', showCart);
    cartBar.addEventListener('click', showCart);
    for (const [id, product] of catalogue) {
      const counter = quantityTemplate.cloneNode(true);
      product.counter = counter;
      product.button.after(counter);
      function adjust(delta) {
        step = 1;
        change(id, delta, false);
        const target = counter.hidden ? product.button :
          counter.querySelector(`[data-change="${delta}"]:enabled`) ?? counter.querySelector('button:enabled');
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      product.card.querySelector('.belgrade-info-dialog')?.addEventListener('kitchen-view', () => {
        measure('view_item', new Map([[id, 1]]));
      });
      infoPanels.get(product.card)?.connect(() => {
        const amount = quantities.get(id) ?? 0;
        return {
          available: product.orderable && !submitting && !product.card.hidden,
          limit: maxQuantity - amount, amount, priceRsd: product.price,
          discountAt: goodsDiscount ? goodsDiscount.minPacks - [...quantities.values()].reduce((sum, n) => sum + n, 0) : Infinity,
          status: endpoint ? product.availability.textContent : ''
        };
      }, delta => {
        step = 1;
        if (delta) change(id, delta, false);
        else render();
        showCart();
      });
      product.button.addEventListener('click', () => adjust(1));
      counter.querySelectorAll('[data-change]').forEach(button => {
        button.setAttribute('aria-describedby', product.availability.id);
        button.addEventListener('click', () => adjust(Number(button.dataset.change)));
      });
    }
    render();
    gift?.start();
    void refreshCatalogue();
    if (endpoint) {
      const refreshVisibleCatalogue = () => {
        if (!document.hidden && !submitting) void refreshCatalogue();
      };
      document.addEventListener('visibilitychange', refreshVisibleCatalogue);
      window.setInterval(refreshVisibleCatalogue, 30000);
    }
    return () => { render(); syncOffers(); };
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => selectLanguage(button.dataset.language));
  });
  const author = root.querySelector('.reference-author');
  const mobileLayout = window.matchMedia('(max-width: 850px)');
  document.addEventListener('click', event => {
    if (cart.open && !cart.contains(event.target)) cart.open = false;
    if (mobileLayout.matches && author?.open && !author.contains(event.target)) author.open = false;
  });
  cart.addEventListener('keydown', event => {
    if (event.key === 'Escape' && cart.open) {
      cart.open = false;
      cart.querySelector('summary').focus();
    }
  });
})();
