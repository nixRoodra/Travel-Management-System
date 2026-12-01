using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TMS.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddTravelActivities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "TravelActivityId",
                table: "ExpenseItems",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "TravelActivities",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TravelRequestId = table.Column<int>(type: "int", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Location = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    StartDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TravelActivities", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TravelActivities_TravelRequests_TravelRequestId",
                        column: x => x.TravelRequestId,
                        principalTable: "TravelRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ExpenseItems_TravelActivityId",
                table: "ExpenseItems",
                column: "TravelActivityId",
                unique: true,
                filter: "[TravelActivityId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_TravelActivities_TravelRequestId",
                table: "TravelActivities",
                column: "TravelRequestId");

            migrationBuilder.AddForeignKey(
                name: "FK_ExpenseItems_TravelActivities_TravelActivityId",
                table: "ExpenseItems",
                column: "TravelActivityId",
                principalTable: "TravelActivities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ExpenseItems_TravelActivities_TravelActivityId",
                table: "ExpenseItems");

            migrationBuilder.DropTable(
                name: "TravelActivities");

            migrationBuilder.DropIndex(
                name: "IX_ExpenseItems_TravelActivityId",
                table: "ExpenseItems");

            migrationBuilder.DropColumn(
                name: "TravelActivityId",
                table: "ExpenseItems");
        }
    }
}
