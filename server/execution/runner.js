const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const TEMP_DIR = path.join(__dirname, '../../temp');

if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
}

const runCode = async (language, code, input, timeLimit = 2000, memoryLimit = 256) => {
    // Check if Docker is available
    const dockerAvailable = await new Promise(resolve => {
        exec('docker -v', (err) => resolve(!err));
    });

    const jobId = uuidv4();
    const filename = `${jobId}.${language === 'cpp' ? 'cpp' : 'py'}`;
    const filePath = path.join(TEMP_DIR, filename);
    const inputPath = path.join(TEMP_DIR, `${jobId}.txt`); // Use .txt for input file

    await fs.promises.writeFile(filePath, code);
    await fs.promises.writeFile(inputPath, input || '');

    return new Promise((resolve, reject) => {
        let command = '';
        const limit = `${memoryLimit}m`;

        if (dockerAvailable) {
            const volumePath = path.resolve(TEMP_DIR);
            if (language === 'python') {
                command = `docker run --rm --memory=${limit} --network none -v "${volumePath}:/app" -w /app coding-battle-runner python3 ${filename} < ${jobId}.txt`;
            } else if (language === 'cpp') {
                command = `docker run --rm --memory=${limit} --network none -v "${volumePath}:/app" -w /app coding-battle-runner sh -c "g++ ${filename} -o ${jobId}.out && ./${jobId}.out < ${jobId}.txt"`;
            }
        } else {
            // Local Fallback
            if (language === 'python') {
                // Use 'python' or 'python3' based on earlier check (assuming 'python' works for now based on version check)
                command = `python "${filePath}" < "${inputPath}"`;
            } else {
                return resolve({
                    status: 'Runtime Error',
                    output: 'C++ execution requires Docker or local g++. Only Python is supported locally.'
                });
            }
        }

        exec(command, { timeout: timeLimit }, (error, stdout, stderr) => {
            // Cleanup files
            fs.unlink(filePath, () => { });
            fs.unlink(inputPath, () => { });
            if (language === 'cpp') {
                fs.unlink(path.join(TEMP_DIR, `${jobId}.out`), () => { });
            }

            if (error) {
                if (error.killed) {
                    return resolve({ status: 'Time Limit Exceeded', output: 'Time Limit Exceeded' });
                }
                return resolve({ status: 'Runtime Error', output: stderr || error.message });
            }
            resolve({ status: 'Accepted', output: stdout.trim() });
        });
    });
};

module.exports = { runCode };
