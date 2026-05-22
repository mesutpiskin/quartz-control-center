import { connectionManager } from '../db/connectionManager';
import { DatabaseConnection } from '../db/databaseTypes';
import {
    JobDetail,
    TriggerInfo,
    ExecutingJob,
    SchedulerInfo,
    SchedulerStatistics
} from '../models/job.model';
import cronstrue from 'cronstrue';

/**
 * Service for Quartz job operations using direct SQL queries
 */
export class QuartzService {
    private getSchemaPrefix(schema?: string): string {
        return schema ? `${schema}.` : '';
    }

    /**
     * Get all jobs from QRTZ_JOB_DETAILS
     */
    async getAllJobs(config: DatabaseConnection, filterGroup?: string): Promise<JobDetail[]> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        let query = `
      SELECT 
        sched_name,
        job_name,
        job_group,
        description,
        job_class_name,
        is_durable,
        is_nonconcurrent,
        is_update_data,
        requests_recovery,
        job_data
      FROM ${prefix}qrtz_job_details
    `;

        const params: any[] = [];
        if (filterGroup) {
            query += ' WHERE job_group = $1';
            params.push(filterGroup);
        }

        query += ' ORDER BY job_group, job_name';

        const result = await pool.query(query, params);

        return result.rows.map((row: any) => ({
            schedName: row.sched_name,
            jobName: row.job_name,
            jobGroup: row.job_group,
            description: row.description,
            jobClassName: row.job_class_name,
            isDurable: row.is_durable,
            isNonconcurrent: row.is_nonconcurrent,
            isUpdateData: row.is_update_data,
            requestsRecovery: row.requests_recovery,
            jobData: this.parseJobData(row.job_data)
        }));
    }

    /**
     * Get a specific job by name and group
     */
    async getJob(config: DatabaseConnection, jobName: string, jobGroup: string): Promise<JobDetail | null> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const query = `
      SELECT 
        sched_name,
        job_name,
        job_group,
        description,
        job_class_name,
        is_durable,
        is_nonconcurrent,
        is_update_data,
        requests_recovery,
        job_data
      FROM ${prefix}qrtz_job_details
      WHERE job_name = $1 AND job_group = $2
    `;

        const result = await pool.query(query, [jobName, jobGroup]);

        if (result.rows.length === 0) {
            return null;
        }

        const row = result.rows[0];
        return {
            schedName: row.sched_name,
            jobName: row.job_name,
            jobGroup: row.job_group,
            description: row.description,
            jobClassName: row.job_class_name,
            isDurable: row.is_durable,
            isNonconcurrent: row.is_nonconcurrent,
            isUpdateData: row.is_update_data,
            requestsRecovery: row.requests_recovery,
            jobData: this.parseJobData(row.job_data)
        };
    }

    /**
     * Get all triggers
     */
    async getAllTriggers(config: DatabaseConnection, filterJob?: { jobName: string; jobGroup: string }): Promise<TriggerInfo[]> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        let query = `
      SELECT 
        t.sched_name,
        t.trigger_name,
        t.trigger_group,
        t.job_name,
        t.job_group,
        t.description,
        t.next_fire_time,
        t.prev_fire_time,
        t.priority,
        t.trigger_state,
        t.trigger_type,
        t.start_time,
        t.end_time,
        t.calendar_name,
        t.misfire_instr,
        c.cron_expression,
        c.time_zone_id
      FROM ${prefix}qrtz_triggers t
      LEFT JOIN ${prefix}qrtz_cron_triggers c 
        ON t.sched_name = c.sched_name 
        AND t.trigger_name = c.trigger_name 
        AND t.trigger_group = c.trigger_group
    `;

        const params: any[] = [];
        if (filterJob) {
            query += ' WHERE t.job_name = $1 AND t.job_group = $2';
            params.push(filterJob.jobName, filterJob.jobGroup);
        }

        query += ' ORDER BY t.trigger_group, t.trigger_name';

        const result = await pool.query(query, params);

        return result.rows.map((row: any) => ({
            schedName: row.sched_name,
            triggerName: row.trigger_name,
            triggerGroup: row.trigger_group,
            jobName: row.job_name,
            jobGroup: row.job_group,
            description: row.description,
            nextFireTime: row.next_fire_time ? parseInt(row.next_fire_time) : undefined,
            prevFireTime: row.prev_fire_time ? parseInt(row.prev_fire_time) : undefined,
            priority: row.priority,
            triggerState: row.trigger_state,
            triggerType: row.trigger_type,
            startTime: parseInt(row.start_time),
            endTime: row.end_time ? parseInt(row.end_time) : undefined,
            calendarName: row.calendar_name,
            misfireInstr: row.misfire_instr,
            cronExpression: row.cron_expression,
            timeZoneId: row.time_zone_id
        }));
    }

    /**
     * Get currently executing jobs
     */
    async getExecutingJobs(config: DatabaseConnection): Promise<ExecutingJob[]> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const query = `
      SELECT 
        sched_name,
        entry_id,
        trigger_name,
        trigger_group,
        instance_name,
        fired_time,
        sched_time,
        priority,
        state,
        job_name,
        job_group,
        is_nonconcurrent,
        requests_recovery
      FROM ${prefix}qrtz_fired_triggers
      ORDER BY fired_time DESC
    `;

        const result = await pool.query(query);

        return result.rows.map((row: any) => ({
            schedName: row.sched_name,
            entryId: row.entry_id,
            triggerName: row.trigger_name,
            triggerGroup: row.trigger_group,
            instanceName: row.instance_name,
            firedTime: parseInt(row.fired_time),
            schedTime: parseInt(row.sched_time),
            priority: row.priority,
            state: row.state,
            jobName: row.job_name,
            jobGroup: row.job_group,
            isNonconcurrent: row.is_nonconcurrent,
            requestsRecovery: row.requests_recovery
        }));
    }

    /**
     * Get scheduler information
     */
    async getSchedulerInfo(config: DatabaseConnection): Promise<SchedulerInfo[]> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const query = `
      SELECT 
        sched_name,
        instance_name,
        last_checkin_time,
        checkin_interval
      FROM ${prefix}qrtz_scheduler_state
      ORDER BY instance_name
    `;

        const result = await pool.query(query);

        return result.rows.map((row: any) => ({
            schedName: row.sched_name,
            instanceName: row.instance_name,
            lastCheckinTime: parseInt(row.last_checkin_time),
            checkinInterval: parseInt(row.checkin_interval)
        }));
    }

    /**
     * Get scheduler statistics
     */
    async getStatistics(config: DatabaseConnection): Promise<SchedulerStatistics> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const [jobsResult, triggersResult, executingResult, pausedResult, instancesResult] = await Promise.all([
            pool.query(`SELECT COUNT(*) as count FROM ${prefix}qrtz_job_details`),
            pool.query(`SELECT COUNT(*) as count FROM ${prefix}qrtz_triggers`),
            pool.query(`SELECT COUNT(*) as count FROM ${prefix}qrtz_fired_triggers`),
            pool.query(`SELECT COUNT(*) as count FROM ${prefix}qrtz_triggers WHERE trigger_state = 'PAUSED'`),
            pool.query(`SELECT COUNT(*) as count FROM ${prefix}qrtz_scheduler_state`)
        ]);

        return {
            totalJobs: parseInt(jobsResult.rows[0].count),
            totalTriggers: parseInt(triggersResult.rows[0].count),
            executingJobs: parseInt(executingResult.rows[0].count),
            pausedTriggers: parseInt(pausedResult.rows[0].count),
            schedulerInstances: parseInt(instancesResult.rows[0].count)
        };
    }

    /**
     * Parse job data from bytea format
     */
    private parseJobData(jobData: Buffer | null): Record<string, any> | undefined {
        if (!jobData || jobData.length === 0) {
            return undefined;
        }

        // For now, return empty object - parsing Java serialized objects is complex
        // In a real implementation, you'd need to deserialize the Java object
        return {};
    }

    /**
     * Delete a job
     */
    async deleteJob(config: DatabaseConnection, jobName: string, jobGroup: string): Promise<boolean> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        // Delete triggers first (foreign key constraint)
        await pool.query(
            `DELETE FROM ${prefix}qrtz_triggers WHERE job_name = $1 AND job_group = $2`,
            [jobName, jobGroup]
        );

        // Delete job
        const result = await pool.query(
            `DELETE FROM ${prefix}qrtz_job_details WHERE job_name = $1 AND job_group = $2`,
            [jobName, jobGroup]
        );

        return result.rowCount !== null && result.rowCount > 0;
    }

    /**
     * Pause a trigger
     */
    async pauseTrigger(config: DatabaseConnection, triggerName: string, triggerGroup: string): Promise<boolean> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const result = await pool.query(
            `UPDATE ${prefix}qrtz_triggers SET trigger_state = 'PAUSED' 
       WHERE trigger_name = $1 AND trigger_group = $2 AND trigger_state != 'PAUSED'`,
            [triggerName, triggerGroup]
        );

        return result.rowCount !== null && result.rowCount > 0;
    }

    /**
     * Resume a trigger
     */
    async resumeTrigger(config: DatabaseConnection, triggerName: string, triggerGroup: string): Promise<boolean> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const result = await pool.query(
            `UPDATE ${prefix}qrtz_triggers SET trigger_state = 'WAITING' 
       WHERE trigger_name = $1 AND trigger_group = $2 AND trigger_state = 'PAUSED'`,
            [triggerName, triggerGroup]
        );

        return result.rowCount !== null && result.rowCount > 0;
    }

    /**
     * Validate cron expression
     */
    validateCronExpression(cronExpression: string): { valid: boolean; error?: string; readable?: string } {
        try {
            // Use cronstrue to validate and get readable format
            const readable = cronstrue.toString(cronExpression);
            return {
                valid: true,
                readable
            };
        } catch (error: any) {
            return {
                valid: false,
                error: error.message || 'Invalid cron expression'
            };
        }
    }

    /**
     * Parse cron expression to human-readable format
     */
    parseCronExpression(cronExpression: string): string {
        try {
            return cronstrue.toString(cronExpression);
        } catch (error) {
            return cronExpression;
        }
    }



    /**
     * Update trigger cron expression
     */
    async updateTriggerCronExpression(
        config: DatabaseConnection,
        triggerName: string,
        triggerGroup: string,
        newCronExpression: string
    ): Promise<boolean> {
        // Validate cron expression first
        const validation = this.validateCronExpression(newCronExpression);
        if (!validation.valid) {
            throw new Error(`Invalid cron expression: ${validation.error}`);
        }

        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        // Update cron expression in qrtz_cron_triggers
        const cronResult = await pool.query(
            `UPDATE ${prefix}qrtz_cron_triggers 
       SET cron_expression = $1 
       WHERE trigger_name = $2 AND trigger_group = $3`,
            [newCronExpression, triggerName, triggerGroup]
        );

        if (cronResult.rowCount === 0) {
            throw new Error('Trigger not found or is not a cron trigger');
        }

        // Let Quartz scheduler recalculate next_fire_time itself
        // We'll just mark to ensure the trigger is re-evaluated
        await pool.query(
            `UPDATE ${prefix}qrtz_triggers 
       SET next_fire_time = 0 
       WHERE trigger_name = $1 AND trigger_group = $2`,
            [triggerName, triggerGroup]
        );

        return true;
    }

    /**
     * Get all Quartz tables with row counts
     */
    async getQuartzTables(config: DatabaseConnection): Promise<Array<{ name: string; rowCount: number; description: string }>> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);
        const schemaName = config.schema || 'public';

        // Get all tables that start with qrtz_
        const tablesQuery = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = $1 
              AND table_name LIKE 'qrtz_%'
            ORDER BY table_name
        `;

        const tablesResult = await pool.query(tablesQuery, [schemaName]);
        const tables = [];

        // Table descriptions
        const descriptions: Record<string, string> = {
            'qrtz_job_details': 'Job definitions and configurations',
            'qrtz_triggers': 'Trigger configurations and schedules',
            'qrtz_simple_triggers': 'Simple trigger details',
            'qrtz_cron_triggers': 'Cron expression triggers',
            'qrtz_simprop_triggers': 'Simple property triggers',
            'qrtz_blob_triggers': 'Binary large object triggers',
            'qrtz_fired_triggers': 'Currently executing jobs',
            'qrtz_calendars': 'Calendar definitions',
            'qrtz_paused_trigger_grps': 'Paused trigger groups',
            'qrtz_scheduler_state': 'Scheduler instance states',
            'qrtz_locks': 'Scheduler locks'
        };

        for (const row of tablesResult.rows) {
            const tableName = row.table_name;
            try {
                const countQuery = `SELECT COUNT(*) as count FROM ${prefix}${tableName}`;
                const countResult = await pool.query(countQuery);
                const rowCount = parseInt(countResult.rows[0].count, 10);

                tables.push({
                    name: tableName,
                    rowCount,
                    description: descriptions[tableName] || 'Quartz table'
                });
            } catch (error) {
                // If count fails, still include the table with 0 count
                tables.push({
                    name: tableName,
                    rowCount: 0,
                    description: descriptions[tableName] || 'Quartz table'
                });
            }
        }

        return tables;
    }

    /**
     * Get paginated table data
     */
    async getTableData(
        config: DatabaseConnection,
        tableName: string,
        page: number = 1,
        pageSize: number = 50
    ): Promise<{ data: any[]; total: number; page: number; pageSize: number }> {
        // Validate table name (must start with qrtz_)
        if (!tableName.startsWith('qrtz_')) {
            throw new Error('Invalid table name. Only Quartz tables (qrtz_*) are allowed.');
        }

        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);
        const offset = (page - 1) * pageSize;

        // Get total count
        const countQuery = `SELECT COUNT(*) as count FROM ${prefix}${tableName}`;
        const countResult = await pool.query(countQuery);
        const total = parseInt(countResult.rows[0].count, 10);

        // Get paginated data
        const dataQuery = `SELECT * FROM ${prefix}${tableName} LIMIT $1 OFFSET $2`;
        const dataResult = await pool.query(dataQuery, [pageSize, offset]);

        return {
            data: dataResult.rows,
            total,
            page,
            pageSize
        };
    }

    /**
     * Get table column schema information
     */
    async getTableSchema(
        config: DatabaseConnection,
        tableName: string
    ): Promise<Array<{ name: string; type: string; nullable: boolean; default: string | null }>> {
        // Validate table name (must start with qrtz_)
        if (!tableName.startsWith('qrtz_')) {
            throw new Error('Invalid table name. Only Quartz tables (qrtz_*) are allowed.');
        }

        const pool = await connectionManager.getPool(config);
        const schemaName = config.schema || 'public';

        const query = `
            SELECT 
                column_name,
                data_type,
                is_nullable,
                column_default
            FROM information_schema.columns
            WHERE table_schema = $1 
              AND table_name = $2
            ORDER BY ordinal_position
        `;

        const result = await pool.query(query, [schemaName, tableName]);

        return result.rows.map((row: any) => ({
            name: row.column_name,
            type: row.data_type,
            nullable: row.is_nullable === 'YES',
            default: row.column_default
        }));
    }

    /**
     * Trigger a job immediately by creating a one-time simple trigger
     */
    async triggerJobNow(
        config: DatabaseConnection,
        jobName: string,
        jobGroup: string,
        jobData?: Record<string, any>
    ): Promise<{ success: boolean; triggerName: string }> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        // First verify the job exists
        const jobCheck = await pool.query(
            `SELECT sched_name FROM ${prefix}qrtz_job_details WHERE job_name = $1 AND job_group = $2`,
            [jobName, jobGroup]
        );

        if (jobCheck.rows.length === 0) {
            throw new Error(`Job ${jobGroup}.${jobName} not found`);
        }

        const schedName = jobCheck.rows[0].sched_name;
        const triggerName = `MANUAL_${jobName}_${Date.now()}`;
        const triggerGroup = 'MANUAL_TRIGGERS';
        const now = Date.now();

        // Insert into qrtz_triggers
        await pool.query(
            `INSERT INTO ${prefix}qrtz_triggers 
             (sched_name, trigger_name, trigger_group, job_name, job_group, 
              description, next_fire_time, prev_fire_time, priority, trigger_state, 
              trigger_type, start_time, end_time, calendar_name, misfire_instr, job_data)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
            [
                schedName,
                triggerName,
                triggerGroup,
                jobName,
                jobGroup,
                `Manual trigger for ${jobName}`,
                now,      // next_fire_time
                null,     // prev_fire_time
                5,        // priority
                'WAITING', // trigger_state
                'SIMPLE', // trigger_type
                now,      // start_time
                null,     // end_time
                null,     // calendar_name
                0,        // misfire_instr
                null      // job_data
            ]
        );

        // Insert into qrtz_simple_triggers for one-time execution
        await pool.query(
            `INSERT INTO ${prefix}qrtz_simple_triggers 
             (sched_name, trigger_name, trigger_group, repeat_count, repeat_interval, times_triggered)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [schedName, triggerName, triggerGroup, 0, 0, 0]
        );

        return { success: true, triggerName };
    }

    /**
     * Interrupt a running job by removing it from fired_triggers
     */
    async interruptJob(
        config: DatabaseConnection,
        jobName: string,
        jobGroup: string
    ): Promise<{ interrupted: boolean; count: number }> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        // Delete from fired_triggers to interrupt
        const result = await pool.query(
            `DELETE FROM ${prefix}qrtz_fired_triggers 
             WHERE job_name = $1 AND job_group = $2`,
            [jobName, jobGroup]
        );

        const count = result.rowCount || 0;
        return { interrupted: count > 0, count };
    }

    /**
     * Update job description and properties
     */
    async updateJob(
        config: DatabaseConnection,
        jobName: string,
        jobGroup: string,
        updates: { description?: string }
    ): Promise<boolean> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const setClauses: string[] = [];
        const params: any[] = [];
        let paramIndex = 1;

        if (updates.description !== undefined) {
            setClauses.push(`description = $${paramIndex++}`);
            params.push(updates.description);
        }

        if (setClauses.length === 0) {
            return false;
        }

        params.push(jobName, jobGroup);

        const result = await pool.query(
            `UPDATE ${prefix}qrtz_job_details 
             SET ${setClauses.join(', ')} 
             WHERE job_name = $${paramIndex++} AND job_group = $${paramIndex}`,
            params
        );

        return result.rowCount !== null && result.rowCount > 0;
    }

    /**
     * Copy a job with a new name
     */
    async copyJob(
        config: DatabaseConnection,
        sourceJobName: string,
        sourceJobGroup: string,
        targetJobName: string,
        targetJobGroup?: string
    ): Promise<boolean> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);
        const finalTargetGroup = targetJobGroup || sourceJobGroup;

        // Check if target job already exists
        const existCheck = await pool.query(
            `SELECT 1 FROM ${prefix}qrtz_job_details WHERE job_name = $1 AND job_group = $2`,
            [targetJobName, finalTargetGroup]
        );

        if (existCheck.rows.length > 0) {
            throw new Error(`Job ${finalTargetGroup}.${targetJobName} already exists`);
        }

        // Copy job details
        const result = await pool.query(
            `INSERT INTO ${prefix}qrtz_job_details 
             (sched_name, job_name, job_group, description, job_class_name, 
              is_durable, is_nonconcurrent, is_update_data, requests_recovery, job_data)
             SELECT sched_name, $1, $2, description, job_class_name,
                    is_durable, is_nonconcurrent, is_update_data, requests_recovery, job_data
             FROM ${prefix}qrtz_job_details 
             WHERE job_name = $3 AND job_group = $4`,
            [targetJobName, finalTargetGroup, sourceJobName, sourceJobGroup]
        );

        return result.rowCount !== null && result.rowCount > 0;
    }

    /**
     * Pause all triggers for a job
     */
    async pauseJobTriggers(
        config: DatabaseConnection,
        jobName: string,
        jobGroup: string
    ): Promise<{ paused: number }> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const result = await pool.query(
            `UPDATE ${prefix}qrtz_triggers 
             SET trigger_state = 'PAUSED' 
             WHERE job_name = $1 AND job_group = $2 AND trigger_state != 'PAUSED'`,
            [jobName, jobGroup]
        );

        return { paused: result.rowCount || 0 };
    }

    /**
     * Resume all triggers for a job
     */
    async resumeJobTriggers(
        config: DatabaseConnection,
        jobName: string,
        jobGroup: string
    ): Promise<{ resumed: number }> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const result = await pool.query(
            `UPDATE ${prefix}qrtz_triggers 
             SET trigger_state = 'WAITING' 
             WHERE job_name = $1 AND job_group = $2 AND trigger_state = 'PAUSED'`,
            [jobName, jobGroup]
        );

        return { resumed: result.rowCount || 0 };
    }

    /**
     * Pause all triggers in the scheduler
     */
    async pauseAllTriggers(config: DatabaseConnection): Promise<void> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        await pool.query(
            `UPDATE ${prefix}qrtz_triggers 
             SET trigger_state = 'PAUSED' 
             WHERE trigger_state != 'PAUSED'`
        );
    }

    /**
     * Resume all triggers in the scheduler
     */
    async resumeAllTriggers(config: DatabaseConnection): Promise<void> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        await pool.query(
            `UPDATE ${prefix}qrtz_triggers 
             SET trigger_state = 'WAITING' 
             WHERE trigger_state = 'PAUSED'`
        );
    }

    /**
     * Get job execution history from fired_triggers
     * Note: Quartz does not maintain history by default, this shows current/recent executions
     */
    async getJobHistory(
        config: DatabaseConnection,
        jobName: string,
        jobGroup: string,
        limit: number = 50
    ): Promise<Array<{
        entryId: string;
        triggerName: string;
        triggerGroup: string;
        firedTime: number;
        scheduledTime: number;
        state: string;
        instanceName: string;
    }>> {
        const pool = await connectionManager.getPool(config);
        const prefix = this.getSchemaPrefix(config.schema);

        const result = await pool.query(
            `SELECT 
                entry_id,
                trigger_name,
                trigger_group,
                fired_time,
                sched_time,
                state,
                instance_name
             FROM ${prefix}qrtz_fired_triggers 
             WHERE job_name = $1 AND job_group = $2
             ORDER BY fired_time DESC
             LIMIT $3`,
            [jobName, jobGroup, limit]
        );

        return result.rows.map((row: any) => ({
            entryId: row.entry_id,
            triggerName: row.trigger_name,
            triggerGroup: row.trigger_group,
            firedTime: parseInt(row.fired_time),
            scheduledTime: parseInt(row.sched_time),
            state: row.state,
            instanceName: row.instance_name
        }));
    }
}

export const quartzService = new QuartzService();
