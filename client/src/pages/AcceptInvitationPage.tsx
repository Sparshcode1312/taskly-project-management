import { AlertCircle, CheckCircle2, FolderKanban, Loader2 } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AmbientGlow } from '@/components/common/AmbientGlow';
import { BrandLogo } from '@/components/common/BrandLogo';
import { RoleBadge } from '@/components/common/RoleBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { useAcceptInvitation, useInvitationPreview } from '@/hooks/useMembers';
import { getApiErrorMessage } from '@/services/api';

export function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token')?.trim() ?? '';

  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const previewQuery = useInvitationPreview(token);
  const acceptInvitation = useAcceptInvitation();

  const returnPath = `/invitations/accept?token=${encodeURIComponent(token)}`;

  const handleAccept = async () => {
    const result = await acceptInvitation.mutateAsync(token);
    navigate(`/workspaces/${result.workspaceId}`, { replace: true });
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-white px-4 py-8">
      <AmbientGlow variant="auth" />

      <Link to="/" className="relative z-10 mb-6">
        <BrandLogo />
      </Link>

      <Card className="glass-panel relative z-10 w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-[#0084FF]" />
            <span>Workspace invitation</span>
          </CardTitle>
          <CardDescription>
            Review your workspace invitation details before joining.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!token ? (
            <div className="space-y-3 py-4 text-center">
              <AlertCircle className="mx-auto h-6 w-6 text-destructive" />
              <p className="text-sm font-medium text-foreground">Missing invitation token</p>
              <Button asChild variant="outline" size="sm">
                <Link to="/dashboard">Go to dashboard</Link>
              </Button>
            </div>
          ) : previewQuery.isLoading || authLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : previewQuery.isError || !previewQuery.data ? (
            <div className="space-y-3 py-4 text-center">
              <AlertCircle className="mx-auto h-6 w-6 text-destructive" />
              <p className="text-sm font-medium text-foreground">Invitation unavailable</p>
              <p className="text-xs text-muted-foreground">
                {getApiErrorMessage(
                  previewQuery.error,
                  'This invitation link is invalid or has expired.'
                )}
              </p>
              <Button asChild variant="outline" size="sm">
                <Link to={isAuthenticated ? '/dashboard' : '/login'}>
                  {isAuthenticated ? 'Back to dashboard' : 'Sign in'}
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl border border-black/[0.08] bg-white/80 p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-foreground">
                    {previewQuery.data.workspaceName}
                  </span>
                  <RoleBadge role={previewQuery.data.role} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Invited by {previewQuery.data.invitedByName} for{' '}
                  <span className="font-medium text-foreground">
                    {previewQuery.data.email}
                  </span>
                </p>
              </div>

              {!isAuthenticated ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Sign in or register using <strong>{previewQuery.data.email}</strong> to
                    accept this invitation.
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button asChild variant="glass" className="flex-1">
                      <Link to={`/login?redirect=${encodeURIComponent(returnPath)}`}>
                        Sign in to accept
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="flex-1">
                      <Link to={`/register?redirect=${encodeURIComponent(returnPath)}`}>
                        Create account
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Signed in as <strong>{user?.email}</strong>.
                  </p>
                  <Button
                    type="button"
                    variant="glass"
                    className="w-full"
                    disabled={acceptInvitation.isPending}
                    onClick={() => void handleAccept()}
                  >
                    {acceptInvitation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    <span>
                      {acceptInvitation.isPending ? 'Joining workspace...' : 'Accept invitation'}
                    </span>
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
