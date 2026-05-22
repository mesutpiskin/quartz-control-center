import { Router } from 'express';
import { quartzService } from '../services/quartzService';
import { asyncHandler } from '../middleware/errorHandler';
import { validateConnection } from '../middleware/validateConnection';
import { DatabaseConnection } from '../db/databaseTypes';

const router = Router();

/**
 * List all jobs
 * POST /api/jobs/list
 */
router.post('/list', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { filterGroup } = req.body;

    const jobs = await quartzService.getAllJobs(connection, filterGroup);

    res.json({ jobs });
}));

/**
 * Get job details
 * POST /api/jobs/detail
 */
router.post('/detail', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { jobName, jobGroup } = req.body;

    if (!jobName || !jobGroup) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'jobName and jobGroup are required'
        });
    }

    const job = await quartzService.getJob(connection, jobName, jobGroup);

    if (!job) {
        return res.status(404).json({
            error: 'Not Found',
            message: `Job ${jobGroup}.${jobName} not found`
        });
    }

    res.json({ job });
}));

/**
 * Delete a job
 * POST /api/jobs/delete
 */
router.post('/delete', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { jobName, jobGroup } = req.body;

    if (!jobName || !jobGroup) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'jobName and jobGroup are required'
        });
    }

    const deleted = await quartzService.deleteJob(connection, jobName, jobGroup);

    if (!deleted) {
        return res.status(404).json({
            error: 'Not Found',
            message: `Job ${jobGroup}.${jobName} not found`
        });
    }

    res.json({
        success: true,
        message: `Job ${jobGroup}.${jobName} deleted successfully`
    });
}));

/**
 * Trigger a job immediately
 * POST /api/jobs/trigger-now
 */
router.post('/trigger-now', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { jobName, jobGroup, jobData } = req.body;

    if (!jobName || !jobGroup) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'jobName and jobGroup are required'
        });
    }

    try {
        const result = await quartzService.triggerJobNow(connection, jobName, jobGroup, jobData);
        res.json({
            success: true,
            message: `Job ${jobGroup}.${jobName} triggered successfully`,
            triggerName: result.triggerName
        });
    } catch (error: any) {
        res.status(400).json({
            error: 'Trigger Failed',
            message: error.message
        });
    }
}));

/**
 * Interrupt a running job
 * POST /api/jobs/interrupt
 */
router.post('/interrupt', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { jobName, jobGroup } = req.body;

    if (!jobName || !jobGroup) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'jobName and jobGroup are required'
        });
    }

    const result = await quartzService.interruptJob(connection, jobName, jobGroup);

    res.json({
        success: result.interrupted,
        message: result.interrupted 
            ? `Interrupted ${result.count} execution(s) of job ${jobGroup}.${jobName}` 
            : `No running executions found for job ${jobGroup}.${jobName}`,
        count: result.count
    });
}));

/**
 * Update job properties
 * POST /api/jobs/update
 */
router.post('/update', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { jobName, jobGroup, description } = req.body;

    if (!jobName || !jobGroup) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'jobName and jobGroup are required'
        });
    }

    const updated = await quartzService.updateJob(connection, jobName, jobGroup, { description });

    if (!updated) {
        return res.status(404).json({
            error: 'Not Found',
            message: `Job ${jobGroup}.${jobName} not found or no changes made`
        });
    }

    res.json({
        success: true,
        message: `Job ${jobGroup}.${jobName} updated successfully`
    });
}));

/**
 * Copy a job
 * POST /api/jobs/copy
 */
router.post('/copy', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { sourceJobName, sourceJobGroup, targetJobName, targetJobGroup } = req.body;

    if (!sourceJobName || !sourceJobGroup || !targetJobName) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'sourceJobName, sourceJobGroup, and targetJobName are required'
        });
    }

    try {
        const copied = await quartzService.copyJob(
            connection, 
            sourceJobName, 
            sourceJobGroup, 
            targetJobName, 
            targetJobGroup
        );

        if (!copied) {
            return res.status(404).json({
                error: 'Not Found',
                message: `Source job ${sourceJobGroup}.${sourceJobName} not found`
            });
        }

        res.json({
            success: true,
            message: `Job copied successfully to ${targetJobGroup || sourceJobGroup}.${targetJobName}`
        });
    } catch (error: any) {
        res.status(400).json({
            error: 'Copy Failed',
            message: error.message
        });
    }
}));

/**
 * Pause all triggers for a job
 * POST /api/jobs/pause-triggers
 */
router.post('/pause-triggers', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { jobName, jobGroup } = req.body;

    if (!jobName || !jobGroup) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'jobName and jobGroup are required'
        });
    }

    const result = await quartzService.pauseJobTriggers(connection, jobName, jobGroup);

    res.json({
        success: true,
        message: `Paused ${result.paused} trigger(s) for job ${jobGroup}.${jobName}`,
        paused: result.paused
    });
}));

/**
 * Resume all triggers for a job
 * POST /api/jobs/resume-triggers
 */
router.post('/resume-triggers', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { jobName, jobGroup } = req.body;

    if (!jobName || !jobGroup) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'jobName and jobGroup are required'
        });
    }

    const result = await quartzService.resumeJobTriggers(connection, jobName, jobGroup);

    res.json({
        success: true,
        message: `Resumed ${result.resumed} trigger(s) for job ${jobGroup}.${jobName}`,
        resumed: result.resumed
    });
}));

/**
 * Get job execution history
 * POST /api/jobs/history
 */
router.post('/history', validateConnection, asyncHandler(async (req: any, res: any) => {
    const connection: DatabaseConnection = req.body.connection;
    const { jobName, jobGroup, limit } = req.body;

    if (!jobName || !jobGroup) {
        return res.status(400).json({
            error: 'Validation Error',
            message: 'jobName and jobGroup are required'
        });
    }

    const history = await quartzService.getJobHistory(connection, jobName, jobGroup, limit || 50);

    res.json({ history });
}));

export default router;
