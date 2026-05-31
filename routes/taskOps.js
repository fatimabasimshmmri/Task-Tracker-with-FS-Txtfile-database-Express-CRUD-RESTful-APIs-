const express = require('express');
const fs = require('fs');
const task = express();
const filePath = 'TaskList.txt';

function readAllTasks() {
    if (!fs.existsSync(filePath)) return;
    const fileContent = fs.readFileSync(filePath, 'utf-8').trim();
    if (!fileContent) return;

    return fileContent.split('\n').map(line => JSON.parse(line));
}
//Get all tasks
task.get("/tasks", (req, res) =>{
    const dataArray = readAllTasks();

    if (dataArray.length > 0)
    {   console.log("Retrieved following tasks: ");
        res.status(200).json(dataArray);
    }else
    {
        res.status(404).send("No tasks added to the list.");
    }
})

//Add a new task
task.post("/tasks", (req,res) =>{
    const {title, contents} = req.body;
    if (!title || typeof title !== 'string' || title.trim() === ''){
    return res.status(400).json({error: 'Invalid input: title field is required.'});
    }
    if (!contents || typeof contents !== 'string' || contents.trim() === ''){
    return res.status(400).json({error: 'Invalid input: contents field is required.'});
    } 
    const newTask = {
        id: crypto.randomUUID(),
        title: title.trim(),
        contents: contents.trim(),
        status: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    fs.appendFileSync(filePath, JSON.stringify(newTask)+ '\n', 'utf8');
    res.status(201).json({message: 'Task successfully added.', task: newTask});
});

//Delete a task
task.delete("/tasks/:id", (req,res)=>{
    const targetId = req.params.id;
    if (!id) {
        return res.status(400).json({error: 'Invalid input: id field is requred.'});
    }
    const tempFilePath = filePath + '.tmp';
    const readStream = fs.createReadStream(filePath);
    const writeStream = fs.createWriteStream(tempFilePath);
    const rl = Readline.createInterface({input: readStream});
    let itemDeleted=false;
        for await (const line of rl) {
            if (!line.trim()) continue;
            const currentTask = JSON.parse(line);
            if (currentTask.id === targetId) {
                itemDeleted = true;
            } else {
                writeStream.write(line + '\n');
            }
        }
    writeStream.end();

    if (!itemDeleted) {
        fs.unlinkSync(tempFilePath);
        return res.status(404).json({ error: `Task with ID ${targetId} not found.` });
    }

    fs.renameSync(tempFilePath, filePath);
    res.status(200).json({ message: `Task with ID ${targetId} successfully deleted.` });
});

task.put("/tasks", (req, res)=>{

});



module.exports.general = public_users;