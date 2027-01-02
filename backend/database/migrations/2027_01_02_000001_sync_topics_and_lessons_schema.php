<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('topics') && ! Schema::hasColumn('topics', 'highlights')) {
            Schema::table('topics', function (Blueprint $table): void {
                $table->json('highlights')
                    ->nullable()
                    ->after('description')
                    ->comment('["Nội dung trọng tâm 1", ...]');
            });
        }

        if (! Schema::hasTable('lessons')) {
            return;
        }

        if (! Schema::hasColumn('lessons', 'description')) {
            Schema::table('lessons', function (Blueprint $table): void {
                $table->text('description')->nullable()->after('slug');
            });
        }

        if (! Schema::hasColumn('lessons', 'activities')) {
            Schema::table('lessons', function (Blueprint $table): void {
                $table->json('activities')
                    ->nullable()
                    ->after('tools_materials')
                    ->comment('[{title, description, simulation_key}]');
            });
        }

        // Align legacy MySQL text/longtext columns to JSON when upgrading an older production DB.
        if (Schema::getConnection()->getDriverName() === 'mysql') {
            $this->ensureMySqlJsonColumn('lessons', 'objectives', '["Mục tiêu 1", ...]');
            $this->ensureMySqlJsonColumn('lessons', 'theory_content', '[{heading, body}]');
        }

        $legacyColumns = array_values(array_filter(
            ['simulation_key', 'simulation_config'],
            static fn (string $column): bool => Schema::hasColumn('lessons', $column),
        ));

        if ($legacyColumns !== []) {
            Schema::table('lessons', function (Blueprint $table) use ($legacyColumns): void {
                $table->dropColumn($legacyColumns);
            });
        }
    }

    public function down(): void
    {
        // Intentionally left empty to avoid dropping columns owned by the base create migrations.
    }

    private function ensureMySqlJsonColumn(string $table, string $column, string $comment): void
    {
        if (! Schema::hasColumn($table, $column)) {
            return;
        }

        $dataType = DB::table('information_schema.COLUMNS')
            ->where('TABLE_SCHEMA', DB::getDatabaseName())
            ->where('TABLE_NAME', $table)
            ->where('COLUMN_NAME', $column)
            ->value('DATA_TYPE');

        if (strtolower((string) $dataType) === 'json') {
            return;
        }

        DB::statement("UPDATE `{$table}` SET `{$column}` = NULL WHERE `{$column}` IS NOT NULL AND NOT JSON_VALID(`{$column}`)");

        $escapedComment = str_replace("'", "''", $comment);
        DB::statement("ALTER TABLE `{$table}` MODIFY COLUMN `{$column}` JSON NULL COMMENT '{$escapedComment}'");
    }
};
