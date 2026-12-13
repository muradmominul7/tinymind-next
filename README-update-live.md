# লাইভ সাইট আপডেট করার নিয়ম (GitHub থেকে)

এই ফাইলটি দেখে প্রতিবার একই ক্রমে লাইভ সাইট আপডেট করুন। আমি এই ফাইলে যা আছে তার বাইরে কিছু করি না, নতুন কিছু লাগলে আলাদা করে যোগ করি।

## কোথায় কী আছে

| জিনিস | লোকাল (আপনার কম্পিউটার) | লাইভ সার্ভার (cPanel) | ঠিকানা |
| --- | --- | --- | --- |
| ব্যাকএন্ড (Bagisto, API) | `C:\laragon\www\tinymind-headless` | `~/tinymind-headless` | https://admin.tinymind.com.bd |
| ফ্রন্টএন্ড (Next.js) | `C:\laragon\www\tinymind-next` | `/home/ezmartco/tinymind-next` | https://tinymind.com.bd |

- লোকালের কমান্ড চলে **Cmder**-এ।
- লাইভের কমান্ড চলে **cPanel > Terminal**-এ।
- ব্যাকআপ জমা হয় সার্ভারের `~/backups` ফোল্ডারে।

## মূল নিয়ম

1. শুধু **কোড** গিটের মাধ্যমে যায়। পণ্য, অর্ডার, সেটিং এবং অ্যাডমিন থেকে আপলোড করা ছবি লাইভ ডাটাবেস ও লাইভ `storage`-এ থাকে, সেগুলো গিটে যায় না।
2. **লোকালের ডাটাবেস কখনো লাইভে ইমপোর্ট করবেন না।**
3. দুটোই বদলালে **আগে ব্যাকএন্ড, পরে ফ্রন্টএন্ড** আপডেট করুন।
4. কোনো স্ক্রিপ্ট ত্রুটি দিলে কিছু জোর করে মুছবেন না, ত্রুটির লেখাটি পাঠিয়ে দিন।
5. গোপন ফাইল কখনো গিটে তুলবেন না: `.env`, `.env.*`, `*.bak`, `env_local*.txt` এবং চাবি বা পাসওয়ার্ড আছে এমন যেকোনো ফাইল।

---

## ধাপ ১. লোকালে কমিট ও পুশ (Cmder)

### ১ক. ব্যাকএন্ড বদলালে

প্রজেক্টে যান:

```
cd /d C:\laragon\www\tinymind-headless
```

কী বদলেছে দেখুন (এখানে কোনো গোপন ফাইল থাকলে সেটি যোগ করবেন না):

```
git status
```

বদলানো ফাইলগুলো যোগ করুন। সব বদলানো ফাইল নিতে চাইলে নিচেরটি, নইলে ফাইলের নাম দিয়ে আলাদা আলাদা `git add` দিন:

```
git add -A
```

কমিট করুন (বার্তা ইংরেজিতে ও ছোট রাখুন):

```
git commit -m "Short note about what changed"
```

পুশ করুন:

```
git push origin main
```

### ১খ. ফ্রন্টএন্ড বদলালে

প্রজেক্টে যান:

```
cd /d C:\laragon\www\tinymind-next
```

এরপর ১ক এর `git status`, `git add`, `git commit`, `git push origin main` একই ক্রমে চালান।

> `git add -A` দেওয়ার আগে `git status` দেখে নিন। তালিকায় `env_local_front.txt`-এর মতো গোপন কিছু থাকলে `-A` দেবেন না, শুধু দরকারি ফাইল নাম দিয়ে যোগ করুন।

---

## ধাপ ২. ব্যাকএন্ড আপডেট (সার্ভারের Terminal)

```
bash ~/deploy-backend.sh
```

স্ক্রিপ্ট বদলানো ফাইলের তালিকা দেখাবে। ঠিক থাকলে `y` লিখুন। স্ক্রিপ্ট নিজে করবে:

- ডাটাবেসের ব্যাকআপ নেবে (সবচেয়ে নতুন ১০টি রাখবে, পুরোনো নিজে মুছবে)
- `git pull` করবে
- দরকার হলে `composer install` ও মাইগ্রেশন চালাবে
- ক্যাশ নতুন করবে

সার্ভারের গিটে হাতে-বদলানো ফাইল থাকলে স্ক্রিপ্ট থেমে যাবে, তখন কিছু মুছবেন না, লেখাটি পাঠান।

## ধাপ ৩. ফ্রন্টএন্ড আপডেট (সার্ভারের Terminal, শুধু ফ্রন্টএন্ড বদলালে)

```
bash ~/deploy-front.sh
```

একইভাবে `y` লিখুন। স্ক্রিপ্ট `git pull`, দরকারে `npm install`, বিল্ড (কয়েক মিনিট লাগে) ও অ্যাপ রিস্টার্ট করবে। বিল্ড চলার সময় টার্মিনাল বন্ধ করবেন না।

## ধাপ ৪. আপডেটের পর দেখুন

সাইট চলছে কি না:

```
curl -sI https://tinymind.com.bd/bn | head -n 6
```

`HTTP/2 200` ও `x-powered-by: Next.js` আসার কথা।

ব্যাকএন্ড উত্তর দিচ্ছে কি না:

```
curl -sI "https://admin.tinymind.com.bd/api/tinymind/site-content?lang=bn" | head -n 6
```

`HTTP/2 200` আসার কথা।

এরপর ব্রাউজারে সাইট খুলে `Ctrl + Shift + R` দিয়ে দেখুন। কোনো পরিবর্তন না দেখালে Cloudflare ক্যাশ পরিষ্কার করুন (Cloudflare > Caching > Purge Everything)।

---

## পরীক্ষার তালিকা (প্রতিবার)

- [ ] লোকালে `git status` দেখে গোপন ফাইল বাদ দিয়ে কমিট ও পুশ হয়েছে
- [ ] ব্যাকএন্ড বদলালে `deploy-backend.sh` সফল হয়েছে
- [ ] ফ্রন্টএন্ড বদলালে `deploy-front.sh` সফল হয়েছে
- [ ] `curl -sI https://tinymind.com.bd/bn` এ `200` এসেছে
- [ ] ব্রাউজারে হোম, পণ্য ও চেকআউট পেজ খুলে দেখা হয়েছে
- [ ] নতুন বানানো ফিচারটি লাইভে কাজ করছে

---

## যদি স্ক্রিপ্ট না চালিয়ে হাতে করতে চান

জরুরি ক্ষেত্রে ছাড়া এটি করবেন না, কারণ হাতে করলে ব্যাকআপ ও যাচাই আপনাকেই মনে রাখতে হয়। **ব্যাকআপ না নিয়ে কখনো মাইগ্রেশন চালাবেন না।** প্রতিটি কমান্ড আলাদা করে চালান।

### ব্যাকএন্ড (সার্ভারের Terminal)

ডাটাবেসের ব্যাকআপ (পুলের আগে):

```
cd ~/tinymind-headless && mkdir -p ~/backups && MYSQL_PWD="$(grep -m1 '^DB_PASSWORD=' .env | cut -d= -f2-)" mysqldump -u "$(grep -m1 '^DB_USERNAME=' .env | cut -d= -f2-)" --single-transaction --no-tablespaces "$(grep -m1 '^DB_DATABASE=' .env | cut -d= -f2-)" | gzip > ~/backups/db-$(date +%Y%m%d-%H%M).sql.gz
```

কোড আনুন:

```
git pull --ff-only origin main
```

কী বদলেছে দেখুন:

```
git diff --name-only ORIG_HEAD HEAD
```

তালিকায় `composer.json` বা `composer.lock` থাকলে:

```
COMPOSER_MEMORY_LIMIT=-1 php ~/bin/composer.phar install --no-dev --optimize-autoloader --no-interaction
```

মাইগ্রেশন (নতুন কিছু না থাকলে কিছুই করে না):

```
php -d memory_limit=512M artisan migrate --force
```

ক্যাশ নতুন করুন:

```
php -d memory_limit=512M artisan optimize:clear
```

```
php -d memory_limit=512M artisan bagisto-api-platform:optimize
```

### ফ্রন্টএন্ড (সার্ভারের Terminal)

Node এনভায়রনমেন্টে ঢুকুন ও প্রজেক্ট ফোল্ডারে যান:

```
source /home/ezmartco/nodevenv/tinymind-next/22/bin/activate && cd /home/ezmartco/tinymind-next
```

কোড আনুন:

```
git pull --ff-only origin main
```

`package.json` বা `package-lock.json` বদলালে (`git diff --name-only ORIG_HEAD HEAD` দিয়ে দেখুন):

```
npm install --include=dev --no-audit --no-fund
```

বিল্ড (কয়েক মিনিট):

```
RAYON_NUM_THREADS=2 CIRCLE_NODE_TOTAL=2 UV_THREADPOOL_SIZE=2 NODE_OPTIONS=--max-old-space-size=1536 npm run build -- --webpack 2>&1 | tail -n 40
```

অ্যাপ রিস্টার্ট:

```
touch tmp/restart.txt
```

---

## ব্যাকআপ ফোল্ডার

কত জায়গা নিচ্ছে ও কয়টি আছে:

```
du -sh ~/backups
```

```
ls -1t ~/backups
```

ফোল্ডারটি শুধু আপনার জন্য রাখুন (ভেতরে গ্রাহকের তথ্য থাকে):

```
chmod 700 ~/backups
```

হাতে-করা ব্যাকআপ জমে থাকলে সবচেয়ে নতুন ৫টি রেখে বাকি মুছতে:

```
ls -1t ~/backups/db-*.sql.gz | tail -n +6 | xargs -r rm -f
```

এই ব্যাকআপ শুধু আপডেটের আগের ফিরে যাওয়ার বিন্দু, নিয়মিত দৈনিক ব্যাকআপ নয়।

---

## সমস্যা হলে

**`git pull` বলছে "Your local changes would be overwritten":** সার্ভারে কোনো ফাইল হাতে বদলানো আছে। কিছু মুছবেন না, ত্রুটির পুরো লেখাটি পাঠান।

**বিল্ড মাঝপথে থেমে গেছে বা মেমরির ত্রুটি:** একই বিল্ড কমান্ড আবার চালান। না হলে লেখাটি পাঠান।

**আপডেটের পর সাইট 404 বা ফাঁকা:**

1. cPanel > Setup Node.js App > `tinymind.com.bd` অ্যাপের পেন্সিল (এডিট) পাতায় যান।
2. **STOP APP** চাপুন, ১০ সেকেন্ড পর **START APP** চাপুন।
3. এই দুটি চালিয়ে ফল পাঠান:

```
cat ~/tinymind-web/.htaccess
```

```
curl -sI https://tinymind.com.bd/bn | head -n 6
```

`.htaccess`-এ `PassengerAppRoot` থাকার কথা।

**লাইভে পরিবর্তন দেখা যাচ্ছে না:** আগে ব্রাউজারে `Ctrl + Shift + R`, তারপর Cloudflare ক্যাশ পরিষ্কার করুন।

**নতুন `.env` মান লাগলে:** সার্ভারের `.env` বা `.env.production`-এ আগে বসাতে হবে। নতুন ফিচারে লাগলে আমি সঠিক লাইন লিখে দেব।
