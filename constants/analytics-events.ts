// Главная
export const CLICK_CATEGORY_BUTTON = 'click_category_button';
export const CLICK_LOGIN_BUTTON = 'click_login_button';
export const CLICK_USER_BUTTON = 'click_user_button';
export const CLICK_POST_AD_BUTTON = 'click_post_ad_button';
export const SEARCH_SUBMIT = 'search_submit'; // query
export const CLICK_LOCATION_BUTTON = 'click_location_button';

// Пункты меню
export const CLICK_ORDERS_BUTTON = 'click_orders_button';
export const CLICK_FAVORITES_BUTTON = 'click_favorites_button';
export const CLICK_CHATS_BUTTON = 'click_chats_button';
export const CLICK_MY_ADS_BUTTON = 'click_my_ads_button';
export const CLICK_SETTINGS_BUTTON = 'click_settings_button';

// Карусель категорий
// export const CLICK_CATEGORY_CAROUSEL = 'click_category_carousel'; // category_id

// Карточка объявления
export const CLICK_PRODUCT_CARD = 'click_product_card'; // product_id
export const CLICK_CARD_FAVORITE = 'click_card_favorite'; // product_id

// Фильтры
export const SELECT_CITY = 'select_city'; // cityId
export const SELECT_CATEGORY = 'select_category'; // category_id
export const SELECT_SUBCATEGORY = 'select_subcategory'; // subcategory_id
export const SELECT_BRAND = 'select_brand'; // brand_id

// Страница объявления
export const VIEW_CONTACT = 'view_contact'; // product_id
export const CLICK_CALL = 'click_call'; // product_id
export const CLICK_CHAT = 'click_chat'; // product_id
export const CLICK_WHATSAPP = 'click_whatsapp'; // product_id
export const CLICK_BUY = 'click_buy'; // product_id
export const CLICK_AD_FAVORITE = 'click_ad_favorite'; // product_id
export const CLICK_AD_PHOTO = 'click_ad_photo'; // product_id
export const CLICK_REPORT_AD = 'click_report_ad'; // product_id
export const CLICK_SHARE_SOCIAL = 'click_share_social'; // product_link, platform
export const CLICK_SELLER_POST = 'click_seller_post'; // product_id, source_product_id
export const CLICK_SELLER_ALL_POSTS = 'click_seller_all_posts'; // seller_id, source_product_id

// Публикация объявления
export const VIEW_POST_FORM_STEP = 'view_post_form_step'; // step
export const CLICK_PUBLISH_POST = 'click_publish_post';
export const PUBLISH_POST_BLOCKED = 'publish_post_blocked'; // reason: login | phone
export const PUBLISH_POST_SUCCESS = 'publish_post_success'; // category_id, photos_count
export const PUBLISH_POST_ERROR = 'publish_post_error'; // kind

// Шеринг своего объявления (экран успеха, "Meus anúncios")
export const SHARE_CLICK = 'share_click'; // channel: whatsapp | copy_link, product_id, placement: post_publish | my_ads

// Авторизация
export const CLICK_SOCIAL_LOGIN = 'click_social_login'; // platform
export const CLICK_EMAIL_LOGIN = 'click_email_login';
export const CLICK_CREATE_ACCOUNT = 'click_create_account';

// Чат
export const CLICK_CHAT_ITEM = 'click_chat_item'; // chat_id
export const CLICK_SEND_MESSAGE = 'click_send_message'; // message_length, chat_id
