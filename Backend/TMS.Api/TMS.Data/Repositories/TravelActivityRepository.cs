using Microsoft.EntityFrameworkCore;
using TMS.Business.Entities;
using TMS.Business.Interfaces.Repositories;
using TMS.Data.Context;

namespace TMS.Data.Repositories;

public class TravelActivityRepository : ITravelActivityRepository
{
    private readonly ApplicationDbContext _context;

    public TravelActivityRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<TravelActivity>> GetTravelActivitiesForRequestAsync(
        int travelRequestId)
    {
        return await _context.TravelActivities
            .AsNoTracking()
            .Include(a => a.ExpenseItem)
            .Where(a => a.TravelRequestId == travelRequestId)
            .OrderBy(a => a.StartDateTime)
            .ToListAsync();
    }

    public async Task<TravelActivity?> GetTravelActivityByIdAsync(
        int activityId,
        int employeeId)
    {
        return await _context.TravelActivities
            .AsNoTracking()
            .Include(a => a.TravelRequest)
            .Include(a => a.ExpenseItem)
            .FirstOrDefaultAsync(a =>
                a.Id == activityId &&
                a.TravelRequest.EmployeeId == employeeId);
    }

    public async Task<TravelActivity?> GetTravelActivityForUpdateAsync(
        int activityId,
        int employeeId)
    {
        return await _context.TravelActivities
            .Include(a => a.TravelRequest)
            .Include(a => a.ExpenseItem)
            .FirstOrDefaultAsync(a =>
                a.Id == activityId &&
                a.TravelRequest.EmployeeId == employeeId);
    }

    public async Task<TravelActivity> CreateTravelActivityAsync(
        TravelActivity activity)
    {
        await _context.TravelActivities.AddAsync(activity);
        await _context.SaveChangesAsync();

        return activity;
    }

    public async Task SaveTravelActivityChangesAsync()
    {
        await _context.SaveChangesAsync();
    }

    public async Task DeleteTravelActivityAsync(TravelActivity activity)
    {
        // Preserve the expense as a standalone expense.
        if (activity.ExpenseItem != null)
        {
            activity.ExpenseItem.TravelActivityId = null;
            activity.ExpenseItem.TravelActivity = null;
        }

        _context.TravelActivities.Remove(activity);

        await _context.SaveChangesAsync();
    }
}