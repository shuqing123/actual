const express = require('express'),
    router = express.Router(),
    path = require('path'),
    { user, task } = require('../model/sch'),
    multer = require('multer');

// __dirname当前文件所在目录
// process.cwd()node工作目录

const storage = multer.diskStorage({
    //1.指定保存到那个目录
    destination: path.join(process.cwd(), 'public/upload'),
    filename: function (req, file, callback) {
        const h = file.originalname.split('.')
        let filename = `${Date.now()}.${h[h.length - 1]}`;
        // console.log(filename)
        callback(null, filename)
    }
})
//限制文件类型
// const fileFilter = function (req, file, cb) {
//     //没设置允许就是拒绝
//     console.log(file.mimeType)
//     const bol = file.mimeType === 'image/jpeg' || file.mimeType === 'image/png' || file.mimeType === 'image/gif'
//     if (bol) {
//         cb(null, true)
//     }
// }
const upload = multer({
    storage,
    // fileFilter
})

router.post('/upload', upload.single('file'), function (req, res) {
    if (req.file && req.file.error) {
        // 如果有文件上传错误，返回错误响应 
        res.send({ code: 1 });
    } else {
        res.send({
            code: 0,
            data: {
                src: `/upload/${req.file.filename}`
            }
        })
    }

})
//显示任务
router.post('/task/all', async function (req, res) {
    let page = Number(req.body.page);
    let limit = Number(req.body.limit);
    const data = await task.find()
        .populate('author')
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ _id: -1 })//按时间从近到远排序
        .exec();
    const count = await task.countDocuments();
    res.send({
        code: 0,
        data,
        count
    })
})
//显示可以接取的任务
router.post('/task/can', async function (req, res) {
    let page = Number(req.body.page);
    let limit = Number(req.body.limit);
    //false表示可以接取
    const data = await task.find({ can: false })
        .populate('author')
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ _id: -1 })
        .exec();
    const count = await task.countDocuments({ can: false }).exec();
    res.send({
        code: 0,
        data,
        count
    })
})
//显示不可以接取的任务
router.post('/task/notcan', async function (req, res) {
    let page = Number(req.body.page);
    let limit = Number(req.body.limit);
    //true表示不可以接取
    const data = await task.find({ can: true })
        .populate('author')
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ _id: -1 })
        .exec();
    const count = await task.countDocuments({ can: true }).exec();
    res.send({
        code: 0,
        data,
        count
    })
})
//我的发布
router.post('/task/my',async function (req, res) {
    let page = Number(req.body.page);
    let limit = Number(req.body.limit);
    const data = await user.findOne({ _id: req.session._id })
        .populate({
            path:'task.publish',
            options:{
                sort:{_id:-1},
                skip:(page - 1) * limit,
                limit
            }
        })
        .exec()
        // console.log(data.task.publish)
    res.send({
        code:0,
        data:data.task.publish,
        count:data.task.publish.length
    })
})
//已经接取
router.post('/task/ing',async function (req, res) {
    let page = Number(req.body.page);
    let limit = Number(req.body.limit);
    const data = await user.findOne({ _id: req.session._id })
        .populate({
            path:'task.receive',
            options:{
                sort:{_id:-1},
                skip:(page - 1) * limit,
                limit
            }
        })
        .exec()
    res.send({
        code:0,
        data:data.task.receive,
        count:data.task.receive.length
    })
})
//已经完成
router.post('/task/fin',async function (req, res) {
    let page = Number(req.body.page);
    let limit = Number(req.body.limit);
    const data = await user.findOne({ _id: req.session._id })
        .populate({
            path:'task.accomplish',
            options:{
                sort:{_id:-1},
                skip:(page - 1) * limit,
                limit
            }
        })
        .exec()
    res.send({
        code:0,
        data:data.task.accomplish,
        count:data.task.accomplish.length
    })
})

module.exports = router;