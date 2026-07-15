const express = require('express'),
    { user, task } = require('../model/sch'),
    crypto = require('crypto'),
    router = express.Router();

/* 
0.成功
1.失败
2.服务网错误
*/
//首页
router.get('/', function (req, res) {
    // console.log(req.session)
    res.render('index', {
        login: req.session.login,
        username: req.session.username,
        level: req.session.level,
        title: '首页'
    })
})
//注册
router.get('/reg', function (req, res) {
    res.render('reg', {
        title: '注册'
    })
}).post('/reg', function (req, res) {
    // console.log(req.body.username);
    user
        .findOne({ username: req.body.username })
        .then(data => {
            if (data) {
                return res.send({
                    code: 1,
                    msg: '用户已存在'
                })
            }
            //指定用什么方式加密
            const c = crypto.createHash('sha256')
            const password = c.update(req.body.password).digest('hex')
            user.create({
                username: req.body.username,
                password: password
            }).then(date => {
                res.send({
                    code: 0,
                    msg: '注册成功'
                })
            })
        })
})

// 登录
router.get('/login', function (req, res) {
    // console.log(req.session.login);
    res.render('login', {
        login: req.session.login,
        title: '登录'
    })
}).post('/login', function (req, res) {
    // console.log(req.body.username);
    user
        .findOne({ username: req.body.username })
        .then(data => {
            if (data) {
                const c = crypto.createHash('sha256')
                const password = c.update(req.body.password).digest('hex')
                if (data.password === password) {
                    req.session.login = true;
                    req.session.username = data.username;
                    req.session.level = data.level;
                    req.session._id = data._id;
                    // console.log( data._id,req.session._id)
                    return res.send({
                        code: 0,
                        msg: '登录成功'
                    })
                }
                return res.send({
                    code: 1,
                    msg: '密码错误'
                })
            }
            res.send({
                code: 1,
                msg: '用户不存在'
            })
        })
})
//退出
router.get('/logout', function (req, res) {
    req.session.destroy();
    res.redirect('/');
})
//给所有路由设置访问权限
// router.use(function(req,res,next){
//     if(req.session.level>=10){
//         return next()
//     }
//     res.send('没有权限')
// })
//给单独路由设置访问权限
// router.get('/admin',function(req,res){
//     if(req.session.level>=10){
//         return next()
//     }
//     res.send('没有权限')
// },function(req,res){
//     res.send('这里是后台')
// })
router.get('/xq/:id', async function (req, res) {
    const data = await task.findOne({ _id: req.params.id })
        .populate('author receiver.user')
        .exec()
    // console.log(data.num , data.receiver.length)
    //不是-1，表示当前登录用户已接取当前任务
    let a = data.receiver.findIndex(function (val) {
        // console.log(val)
        return String(val.user._id) === req.session._id
    })
    //已到接取人数上限
    if ((data.num === data.receiver.length)) {
        a = 1
    }else {
        a = -1
    }
    // console.log(a)
    res.render('xq', {
        title: '详情页-' + data.title,
        username: req.session.username,
        login: req.session.login,
        level: req.session.level,
        _id: req.session._id,
        data,
        a
    })
    // res.send(data)
}).post('/xq/:id', async function (req, res) {
    // console.log(req.params.id)
    if (!req.session.login) {
        return res.send({
            code: 1,
            msg: '没有登录'
        })
    }

    const taskData = await task.findOne({ _id: req.params.id })
        .populate('author receiver')
        .exec()
    // console.log(String(taskData.author._id), req.session._id)
    if (String(taskData.author._id) === req.session._id) {
        return res.send({
            code: 1,
            msg: '不能接取自己发布的任务'
        })
    }
    const userData = await user.findOne({ _id: req.session._id }).exec()
    // console.log(typeof data.task.receive)
    const a = userData.task.receive.findIndex(function (val) {
        return String(val._id) === req.params.id
    });
    if (!(a === -1)) {
        return res.send({
            code: 1,
            msg: '已经接取'
        })
    }
    if (taskData.receiver.length === taskData.num) {
        return res.send({
            code: 1,
            msg: '已达接取人数上限'
        })
    }
    await task.updateOne(
        { _id: req.params.id },
        { $push: { receiver: { user: req.session._id } } }
    ).exec()
    await user.updateOne(
        { _id: req.session._id },
        { $push: { 'task.receive': req.params.id } }
    ).exec()
    await res.send({
        code: 0,
        msg: '接取成功'
    })
})
router.post('/task/finmsg',async function (req, res) {
    // console.log(req.body)
    await task.updateOne(
        { _id: req.body.taskId },
        { $set: { ['receiver.' + req.body.index + '.msg']: req.body.msg,
            ['receiver.' + req.body.index + '.finmsg']: true }} 
    ).exec()
    await res.send({
        code: 0,
        msg: '评论成功'
    })
})
module.exports = router;