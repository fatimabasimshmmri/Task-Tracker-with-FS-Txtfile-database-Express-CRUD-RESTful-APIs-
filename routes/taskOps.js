const express = require('express');
const fs = require('fs');
const readline = require('readline'); 
const router = express.Router();
const filePath = 'TaskList.txt';



function readAllTasks() {
    if (!fs.existsSync(filePath)) return [];
    const fileContent = fs.readFileSync(filePath, 'utf-8').trim();
    if (!fileContent) return [];

    return fileContent.split('\n').map(line => JSON.parse(line));
}



// Get all tasks
router.get("/tasks", (req, res) => {
    const dataArray = readAllTasks();

    if (dataArray.length > 0) {
        console.log("Retrieved following tasks: ");
        res.status(200).json(dataArray);
    } else {
        res.status(404).send("No tasks added to the list.");
    }
});


// Add a new task
router.post("/tasks", (req, res) => {
    const { title, contents } = req.body;
    if (!title || typeof title !== 'string' || title.trim() === '') {
        return res.status(400).json({ error: 'Invalid input: title field is required.' });
    }
    if (!contents || typeof contents !== 'string' || contents.trim() === '') {
        return res.status(400).json({ error: 'Invalid input: contents field is required.' });
    }
    
    const newTask = {
        id: require('crypto').randomUUID(),
        title: title.trim(),
        contents: contents.trim(),
        status: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    fs.appendFileSync(filePath, JSON.stringify(newTask) + '\n', 'utf8');
    res.status(201).json({ message: 'Task successfully added.', task: newTask });
});

// Delete a task
router.delete("/tasks/:id", async (req, res) => {
    const targetId = req.params.id;
    if (!targetId) {
        return res.status(400).json({ error: 'Invalid input: id field is required.' });
    }
    
    const tempFilePath = filePath + '.tmp';
    const readStream = fs.createReadStream(filePath);
    const writeStream = fs.createWriteStream(tempFilePath);
    const rl = readline.createInterface({ input: readStream });
    let itemDeleted = false;
    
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

    await new Promise((resolve) => {
        writeStream.on('finish', resolve);
    });
    
    if (!itemDeleted) {
        fs.unlinkSync(tempFilePath);
        return res.status(404).json({ error: `Task with ID ${targetId} not found.` });
    }
    
    fs.renameSync(tempFilePath, filePath);
    res.status(200).json({ message: `Task with ID ${targetId} successfully deleted.` });
});

// Update a task
router.put("/tasks/:id", (req, res) => {
    const targetId = req.params.id;
    const { title, contents, status } = req.body;
    
    if (!targetId) {
        return res.status(400).json({ error: 'Task ID is required.' });
    }
    
    const tasks = readAllTasks();
    const taskIndex = tasks.findIndex(task => task.id === targetId);
    
    if (taskIndex === -1) {
        return res.status(404).json({ error: `Task with ID ${targetId} not found.` });
    }
    
    // Update task
    if (title) tasks[taskIndex].title = title.trim();
    if (contents) tasks[taskIndex].contents = contents.trim();
    if (status !== undefined) tasks[taskIndex].status = status;
    tasks[taskIndex].updatedAt = new Date().toISOString();

    fs.writeFileSync(filePath, tasks.map(task => JSON.stringify(task)).join('\n'), 'utf8');
    
    res.status(200).json({ message: 'Task successfully updated.', task: tasks[taskIndex] });
});


module.exports = router;