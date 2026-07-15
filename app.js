const express = require('express'),
  app = express(),
  session = require('express-session'),
  MongoStore = require('connect-mongo'),
  mongoose = require('mongoose');


//连接数据库
// mongoose.connect('mongodb://localhost/actual');
mongoose.connect('mongodb://localhost:27017/actual')
  .then(() => console.log('MongoDB 连接成功'))
  .catch((err) => console.error('MongoDB 连接失败', err));


app.use(session({
  secret: 'djailjfl',//密匙
  rolling: true,//每次操作重新设定时间
  resave: false,//是否每次请求都重新保存数据
  saveUninitialized: false,//初始值
  cookie: { maxAge: 1000 * 60 * 60 }, // 
  store: MongoStore.create({ mongoUrl: 'mongodb://localhost/blog' })
}));

//获取post参数
app.use(express.json());
app.use(express.urlencoded());

//静态资源目录
app.use(express.static(__dirname + '/public'));

//模板引擎
app.set('views', __dirname + '/view');
app.set('view engine', 'ejs');


app.use('/', require('./router/index.js'));
app.use('/api',require('./router/api.js'))
app.use('/admin',require('./router/admin.js'))

app.listen(666)


//pm2