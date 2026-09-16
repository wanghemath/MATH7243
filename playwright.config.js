import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'*.spec.js',timeout:90000,workers:1,use:{baseURL:process.env.APP_TEST_URL||'http://127.0.0.1:5186',channel:'chrome',headless:true,viewport:{width:1440,height:1080},screenshot:'only-on-failure',launchOptions:{args:['--enable-unsafe-swiftshader']}},reporter:'list'});
