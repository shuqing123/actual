const express = require('express'),
    { user, task } = require('../model/sch'),
    crypto = require('crypto'),
    router = express.Router();

//给所有路由设置访问权限
router.use(function (req, res, next) {
    if (req.session.login) {
        if (req.session.level >= 10) {
            return next()
        }
        return res.send('没有权限')
    }
    res.send('没有登录')
});
//获取所有用户
router.get('/user', function (req, res) {
    res.render('admin/user', {
        username: req.session.username,
        title: '用户管理'
    })
}).post('/user', function (req, res) {
    // console.log(req.body)
    let page = Number(req.body.page);
    let limit = Number(req.body.limit);
    //总共多少条数据
    user.find().countDocuments().then(count => {
        // console.log(count)
        //从第几个开始查找多少个
        user.find()
            .skip((page - 1) * limit)
            .limit(limit)
            .then(data => {
                res.send({
                    code: 0,
                    data,
                    count
                })
            });
    });
})
//用户是否可用
router.post('/user/reuserd', async function (req, res) {
    // console.log(req.body)
    //不能修改管理员等级大于或等于用户等级的管理员但是可以修改自己的
    const data = await user.findOne({ _id: req.body._id }).exec()
    // console.log(req.session.level , data.level)
    if (req.session.level > data.level || req.session._id === String(data._id)) {
        // console.log(111)
        user
            .updateOne({ _id: req.body._id }, { $set: { used: req.body.used } })
            .then(() => {
                res.send({ code: 0, msg: '修改成功' })
            })
    } else {
        res.send({ code: 1, msg: '权限不够' })
    }

})
//删除用户
router.post('/user/del', function (req, res) {
    if (!req.body._id) {
        return res.send({ code: 1, data: '参数不正确' })
    }
    // 关联的文章/任务 删除
    // 1普通 2管理员 3超级管理员 999
    // a登陆 a执行删除用户    
    user.findOne({ _id: req.body._id }).then((data) => {
        // console.log( req.session._id,data._id)
        if (req.session._id === String(data._id)) {
            return res.send({ code: 1, msg: '不能删除自己' })
        }
        if (data.level >= 999) {
            return res.send({ code: 1, msg: '不能删除超级管理员' })
        }
        // 管理员之见不能互相删除
        if (req.session.level < 999 && data.level >= 10) {
            return res.send({ code: 1, msg: '不能删除管理员' })
        }
        // 删除用户数据
        // console.log(req.body._id)
        task.deleteMany({ author: req.body._id }).exec(); // 删除用户发布的文章/任务
        //删除用户
        user.deleteOne({ _id: req.body._id }).then(() => {
            res.send({ code: 0, msg: '删除成功' })
        });
        // 删除用户接取的任务/评论
        task.updateMany({ 'receiver.user': req.body._id },
            { $pull: { 'receiver': { user: req.body._id } } })
            .exec()
    });
});
//改用户级别
router.post('/user/relevel', async function (req, res) {
    //修改的级别不能超过管理员的等级
    if (req.body.level > req.session.level) {
        return res.send({ code: 1, msg: '权限不够' })
    }
    //不能修改管理员等级大于或等于用户等级的管理员
    const data = await user.findOne({ _id: req.body._id }).exec()
    if (req.session.level > data.level) {
        // console.log(111)
        user.updateOne({ _id: req.body._id }, { $set: { level: req.body.level } })
            .then((data) => {
                res.send({ code: 0, msg: '修改成功' })
            })
    } else {
        res.send({ code: 1, msg: '权限不够' })
    }
    // return 和 异步函数有冲突
    // const data = await user.findOne({ _id: req.body._id }).exec()
    // if (req.session.level > data.level) {
    //     console.log(111)
    //     await user.updateOne({ _id: req.body._id }, { $set: { level: req.body.level } })
    //         .then((data) => {
    //             return res.send({ code: 0, msg: '修改成功' })
    //         })
    // } 
    // await res.send({ code: 1, msg: '权限不够' })
});
//发布任务
router.get('/task/add', function (req, res) {
    res.render('admin/addtask', {
        username: req.session.username,
        title: '发布'
    })
}).post('/task/add', function (req, res) {
    const data = req.body;
    data.author = req.session._id;
    // console.log(data)
    task.create(data)
        .then(data => {
            user.updateOne({ _id: req.session._id }, { $push: { 'task.publish': data._id } })
                .exec();
            return res.send({ code: 0, msg: '保存成功' })
        })
        .catch((err) => res.send({ code: 1, msg: '数据库错误' }));
})
//显示任务
router.get('/task/all', function (req, res) {
    res.render('admin/deltask', {
        username: req.session.username,
        title: '任务管理'
    })
}).post('/task/all', async function (req, res) {
    let page = Number(req.body.page);
    let limit = Number(req.body.limit);
    const data = await task.find()
        .populate('author')
        .skip((page - 1) * limit)
        .limit(limit)
        .exec();
    const count = await task.countDocuments();
    res.send({
        code: 0,
        data,
        count
    })
})
//删除任务
router.post('/task/del', async function (req, res) {
    console.log(req.body._id)
    await task.deleteOne({ _id: req.body._id }).exec();
    //删除用户表发布的任务，接取的任务，完成的任务
    await user.updateMany(
        { $or: [{ 'task.publish': req.body._id }, { 'task.receive': req.body._id }, { 'task.accomplish': req.body._id }] },
        { $pull: { 'task.publish': req.body._id, 'task.receive': req.body._id, 'task.accomplish': req.body._id } }
    ).exec();
    await res.send({ code: 0, msg: '删除成功' })
})
module.exports = router;