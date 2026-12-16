# senteio 2.0.121 Sürüm Notları

Bu sürüm; yeni UI metotları, yaygın UI kütüphane bileşenleri (PrimeNG, ngx-toastr, Monaco, daterangepicker) için hazır yardımcılar, Excel okuma desteği ve mevcut metotlara yeni seçenekler getirir. Mevcut kullanım şekillerinin tamamı geriye dönük uyumludur.

Dokümantasyon: https://sente-1.gitbook.io/sente-docs

## Yeni Metotlar

### `isVisible(locator, opt)`
Element DOM'da var ve görünür ise `true`, değilse `false` döner. Beklemez ve hata fırlatmaz; "popup açıksa kapat" gibi koşullu akışlar için kullanılır.

```javascript
if (await isVisible('//div[@role="dialog"]')) await click('//button[@aria-label="Close"]');
```

### `waitUntilHidden(locator, opt)`
Element kaybolana (DOM'dan silinene veya gizlenene) kadar bekler; süre dolarsa hata fırlatır. Varsayılan süre 60 sn'dir (`timeout` ile değiştirilebilir). Yükleme ekranı, modal kapanması gibi durumlarda `notSee` yerine tercih edilmelidir.

```javascript
await waitUntilHidden('//div[contains(@class,"block-ui")]', { timeout: 120 });
```

### `hover(locator, opt)`
Fareyi elementin üzerine getirir; menü, tooltip gibi hover ile açılan öğeler için kullanılır.

### `readXlsx(filePath, { sheet })`
`.xlsx` dosyasının bir sayfasını satır dizisi olarak okur (varsayılan: 1. sayfa). Harici Excel kütüphanesi gerektirmez. `getDownloadFiles` ile birlikte indirilen raporu doğrulamak için idealdir.

```javascript
const [file] = await getDownloadFiles({ name: 'report.xlsx', timeout: 30 });
const rows = await readXlsx(file.fullPath);
```

### UI Bileşen Yardımcıları
Yaygın bileşenlerin tıklama, filtreleme, bekleme ve doğrulama adımlarını tek çağrıda yapar. Varsayılan seçiciler `componentLocators` olarak dışa açılır ve her çağrıda `opt.locators` ile ezilebilir.

| Bileşen | Metotlar |
|---|---|
| `primeng.multiselect` | `select`, `selectOnly`, `selectAll`, `getLabel` |
| `primeng.dropdown` | `select`, `getValue` |
| `primeng.calendar` | `selectDate(xpath, 'YYYY/MM/DD')` |
| `primeng.picklist` | `arrange(items)` |
| `toastr` | `getMessage(text, {timeout})`, `getError({timeout})`, `closeAll()` |
| `monaco` | `type(fieldXpath, text)` |
| `daterangepicker` | `selectRange(toggleXpath, rangeIndex)` |

```javascript
const { primeng, toastr } = sente;
await primeng.dropdown.select('//p-dropdown[@formcontrolname="status"]', 'Inactive');
await toastr.getMessage('Form successfully saved.');
```

## Mevcut Metotlarda Yenilikler

- **`getText`**: `{ all: true }` ile eşleşen tüm elementlerin metinleri dizi olarak döner (beklemez, eşleşme yoksa `[]`).
- **`click`**: `{ retryIfStale: <adet> }` ile "stale element" hatasında tıklama belirtilen sayıda yeniden denenir.
- **`switchToWindow`**: `{ last: true }` ile en son açılan pencereye/sekmeye geçer; `timeout` ile yeni pencerenin açılması beklenir.
- **`getDownloadFiles`**: `{ name, timeout }` ile belirtilen dosyanın inmesi beklenir.
- **`translate(key, params)`**: Çevirideki yer tutucular ikinci parametredeki değerlerle doldurulur.

## Hata Düzeltmeleri

- `getText` alt metotları (`getText.id`, `getText.css` vb.) yanlışlıkla `click` çağırıyordu; düzeltildi. Hata mesajındaki metot adı da düzeltildi.
- `getDownloadFiles` dosyaları değiştirilme zamanına göre yanlış sıralıyordu; en yeni dosya artık ilk sırada.
- `core.log.error` çağrısındaki hata giderildi.

## Bağımlılıklar

- `jszip` (^3.10.1) eklendi (`readXlsx` için). Güncellemeden sonra `npm install` çalıştırın.
