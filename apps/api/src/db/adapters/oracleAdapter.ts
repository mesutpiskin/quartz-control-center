import oracledb from 'oracledb';
import { DatabaseConnection, ConnectionTestResult } from '../databaseTypes';
import { IDatabaseAdapter } from './IDatabaseAdapter';

/**
 * Oracle Database Adapter
 */
export class OracleAdapter implements IDatabaseAdapter {
    async createPool(config: DatabaseConnection): Promise<oracledb.Pool> {
        // Oracle connection string: host:port/database
        const connectString = `${config.host}:${config.port}/${config.database}`;
        
        const pool = await oracledb.createPool({
            user: config.username,
            password: config.password,
            connectString: connectString,
            poolMin: 2,
            poolMax: 10,
            poolIncrement: 1,
            poolTimeout: 60,
        });

        return pool;
    }

    async query(pool: oracledb.Pool, sql: string, params?: any[]): Promise<any> {
        let connection: oracledb.Connection | null = null;
        
        try {
            connection = await pool.getConnection();
            
            // Convert params array to bind object for Oracle (if positional)
            const bindParams = params ? params.reduce((acc, val, idx) => {
                acc[idx] = val;
                return acc;
            }, {} as Record<number, any>) : {};
            
            const result = await connection.execute(sql, bindParams, {
                outFormat: oracledb.OUT_FORMAT_OBJECT,
                autoCommit: true
            });
            
            return result.rows || [];
        } finally {
            if (connection) {
                await connection.close();
            }
        }
    }

    async testConnection(config: DatabaseConnection): Promise<ConnectionTestResult> {
        let connection: oracledb.Connection | null = null;

        try {
            const connectString = `${config.host}:${config.port}/${config.database}`;
            
            connection = await oracledb.getConnection({
                user: config.username,
                password: config.password,
                connectString: connectString,
            });

            const result = await connection.execute(this.getVersionQuery(), [], {
                outFormat: oracledb.OUT_FORMAT_OBJECT
            });
            
            const row = result.rows?.[0] as Record<string, string> | undefined;
            const version = row?.BANNER || row?.VERSION || 'Unknown';

            return {
                success: true,
                message: 'Connection successful',
                serverVersion: version,
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            return {
                success: false,
                message: `Connection failed: ${errorMessage}`,
            };
        } finally {
            if (connection) {
                await connection.close();
            }
        }
    }

    async closePool(pool: oracledb.Pool): Promise<void> {
        await pool.close(0);
    }

    getVersionQuery(): string {
        return 'SELECT * FROM v$version WHERE ROWNUM = 1';
    }

    getSchemaListQuery(): string {
        return `
            SELECT username AS schema_name 
            FROM all_users 
            WHERE username NOT IN ('SYS', 'SYSTEM', 'XDB', 'APEX_040200', 'CTXSYS', 'MDSYS', 'OLAPSYS', 'ORDDATA', 'ORDSYS', 'WMSYS')
            ORDER BY username
        `;
    }

    getTablesInSchemaQuery(schema: string): string {
        return `
            SELECT table_name 
            FROM all_tables 
            WHERE owner = '${schema.toUpperCase()}'
            ORDER BY table_name
        `;
    }

    adaptLimitClause(limit: number): string {
        return `FETCH FIRST ${limit} ROWS ONLY`;
    }
}
